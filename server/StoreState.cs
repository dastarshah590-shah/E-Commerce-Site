using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace ModernStore.Api;

public sealed class StoreState
{
    private readonly object _gate = new();
    private int _orderSequence = 1004;

    public static JsonSerializerOptions JsonOptions { get; } = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public List<Category> Categories { get; private set; } = [];
    public List<Product> Products { get; private set; } = [];
    public List<Review> Reviews { get; private set; } = [];
    public List<User> Users { get; private set; } = [];
    public List<Order> Orders { get; private set; } = [];
    public List<Coupon> Coupons { get; private set; } = [];
    public List<SaleBanner> SaleBanners { get; private set; } = [];
    public List<ReturnRequest> Returns { get; private set; } = [];
    public List<NotificationLog> Notifications { get; private set; } = [];
    public List<AdminActivity> Activities { get; private set; } = [];
    public ShippingSetting ShippingSetting { get; private set; } = new();

    public StoreState(IHostEnvironment environment)
    {
        LoadSeedData(environment.ContentRootPath);
        EnsureUsers();
        NormalizeData();
    }

    public User? GetUserFromRequest(HttpContext context)
    {
        var header = context.Request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var token = header["Bearer ".Length..].Trim();
        if (token.Equals("demo-token-admin", StringComparison.OrdinalIgnoreCase))
        {
            return Users.FirstOrDefault(user => user.Role == "admin");
        }

        if (token.Equals("demo-token-user", StringComparison.OrdinalIgnoreCase) || token.Equals("local-demo-token", StringComparison.OrdinalIgnoreCase))
        {
            return Users.FirstOrDefault(user => user.Role == "user");
        }

        if (!token.StartsWith("dotnet-token-", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var userId = DecodeTokenPayload(token["dotnet-token-".Length..]);
        return Users.FirstOrDefault(user => user.Id == userId);
    }

    public string CreateToken(User user) => $"dotnet-token-{EncodeTokenPayload(user.Id)}";

    public User RegisterUser(string name, string email, string password)
    {
        lock (_gate)
        {
            var user = new User
            {
                Id = NewId("user"),
                Name = name.Trim(),
                Email = email.Trim().ToLowerInvariant(),
                Password = password,
                Role = "user",
                CreatedAt = DateTimeOffset.UtcNow
            };
            Users.Insert(0, user);
            AddActivity("created", "user", user.Id, $"Registered customer {user.Email}", "system");
            return user;
        }
    }

    public IEnumerable<Product> QueryProducts(string? search, string? category, decimal? minPrice, decimal? maxPrice, string? sort, bool activeOnly = true)
    {
        IEnumerable<Product> query = Products;

        if (activeOnly)
        {
            query = query.Where(product => string.Equals(product.Status, "active", StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var needle = search.Trim().ToLowerInvariant();
            query = query.Where(product =>
                new[]
                {
                    product.Name,
                    product.Description,
                    product.Brand,
                    product.Category?.Name,
                    string.Join(" ", product.Tags)
                }
                .Where(value => !string.IsNullOrWhiteSpace(value))
                .Any(value => value!.ToLowerInvariant().Contains(needle)));
        }

        if (!string.IsNullOrWhiteSpace(category) && !category.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var categoryMatch = FindCategory(category);
            query = query.Where(product =>
                product.Category?.Id == category ||
                product.Category?.Slug == category ||
                (categoryMatch is not null && product.Category?.Id == categoryMatch.Id));
        }

        if (minPrice is not null)
        {
            query = query.Where(product => product.Price >= minPrice.Value);
        }

        if (maxPrice is not null)
        {
            query = query.Where(product => product.Price <= maxPrice.Value);
        }

        return sort switch
        {
            "priceAsc" => query.OrderBy(product => product.Price),
            "priceDesc" => query.OrderByDescending(product => product.Price),
            "rating" => query.OrderByDescending(product => product.Rating),
            "popular" => query.OrderByDescending(product => product.NumReviews),
            _ => query.OrderByDescending(product => product.CreatedAt)
        };
    }

    public Category? FindCategory(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return Categories.FirstOrDefault(category =>
            category.Id.Equals(value, StringComparison.OrdinalIgnoreCase) ||
            category.Slug.Equals(value, StringComparison.OrdinalIgnoreCase) ||
            category.Name.Equals(value, StringComparison.OrdinalIgnoreCase));
    }

    public Product? FindProduct(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return Products.FirstOrDefault(product =>
            product.Id.Equals(value, StringComparison.OrdinalIgnoreCase) ||
            product.Slug.Equals(value, StringComparison.OrdinalIgnoreCase) ||
            (product.Sku?.Equals(value, StringComparison.OrdinalIgnoreCase) ?? false));
    }

    public Product SaveProduct(JsonElement body, Product? existing = null)
    {
        lock (_gate)
        {
            var product = BuildProduct(body, existing);
            if (existing is null)
            {
                Products.Insert(0, product);
                AddActivity("created", "product", product.Id, $"Created product {product.Name}");
            }
            else
            {
                var index = Products.FindIndex(item => item.Id == existing.Id);
                if (index >= 0)
                {
                    Products[index] = product;
                }

                AddActivity("updated", "product", product.Id, $"Updated product {product.Name}");
            }

            return product;
        }
    }

    public Category SaveCategory(JsonElement body, Category? existing = null)
    {
        lock (_gate)
        {
            var now = DateTimeOffset.UtcNow;
            var name = body.GetStringValue("name") ?? existing?.Name ?? "New category";
            var category = new Category
            {
                Id = existing?.Id ?? NewId("cat"),
                Name = name,
                Slug = body.GetStringValue("slug") ?? existing?.Slug ?? Slugify(name),
                Description = body.GetStringValue("description") ?? existing?.Description ?? "Men's collection category.",
                Department = body.GetStringValue("department") ?? existing?.Department ?? "Clothing",
                DepartmentSlug = body.GetStringValue("departmentSlug") ?? existing?.DepartmentSlug ?? Slugify(body.GetStringValue("department") ?? "Clothing"),
                Image = body.GetStringValue("image") ?? existing?.Image ?? DefaultCategoryImage,
                IsFeatured = body.GetBoolValue("isFeatured") ?? existing?.IsFeatured ?? false
            };

            if (existing is null)
            {
                Categories.Add(category);
                AddActivity("created", "category", category.Id, $"Created category {category.Name}");
            }
            else
            {
                var index = Categories.FindIndex(item => item.Id == existing.Id);
                if (index >= 0)
                {
                    Categories[index] = category;
                }

                foreach (var product in Products.Where(product => product.Category?.Id == category.Id))
                {
                    product.Category = category;
                    product.UpdatedAt = now;
                }

                AddActivity("updated", "category", category.Id, $"Updated category {category.Name}");
            }

            return category;
        }
    }

    public Coupon SaveCoupon(JsonElement body, Coupon? existing = null)
    {
        lock (_gate)
        {
            var coupon = new Coupon
            {
                Id = existing?.Id ?? NewId("coupon"),
                Code = NormalizeCode(body.GetStringValue("code") ?? existing?.Code ?? "NEWCODE"),
                Name = body.GetStringValue("name") ?? existing?.Name ?? "Store Coupon",
                Type = body.GetStringValue("type") ?? existing?.Type ?? "percent",
                Value = body.GetDecimalValue("value") ?? existing?.Value ?? 0,
                MinSubtotal = body.GetDecimalValue("minSubtotal") ?? existing?.MinSubtotal ?? 0,
                MaxDiscount = body.GetDecimalValue("maxDiscount") ?? existing?.MaxDiscount ?? 0,
                IsActive = body.GetBoolValue("isActive") ?? existing?.IsActive ?? true,
                UsedCount = existing?.UsedCount ?? body.GetIntValue("usedCount") ?? 0,
                UsageLimit = body.GetIntValue("usageLimit") ?? existing?.UsageLimit ?? 0,
                StartsAt = NormalizeOptionalDate(body.GetStringValue("startsAt") ?? existing?.StartsAt),
                EndsAt = NormalizeOptionalDate(body.GetStringValue("endsAt") ?? existing?.EndsAt),
                CreatedAt = existing?.CreatedAt ?? DateTimeOffset.UtcNow,
                UpdatedAt = DateTimeOffset.UtcNow
            };

            if (existing is null)
            {
                Coupons.Insert(0, coupon);
                AddActivity("created", "coupon", coupon.Id, $"Created coupon {coupon.Code}");
            }
            else
            {
                var index = Coupons.FindIndex(item => item.Id == existing.Id);
                if (index >= 0)
                {
                    Coupons[index] = coupon;
                }

                AddActivity("updated", "coupon", coupon.Id, $"Updated coupon {coupon.Code}");
            }

            return coupon;
        }
    }

    public SaleBanner SaveSaleBanner(JsonElement body, SaleBanner? existing = null)
    {
        lock (_gate)
        {
            var banner = new SaleBanner
            {
                Id = existing?.Id ?? NewId("sale"),
                EventType = body.GetStringValue("eventType") ?? existing?.EventType ?? "Store Event",
                Title = body.GetStringValue("title") ?? existing?.Title ?? "Store Sale",
                Subtitle = body.GetStringValue("subtitle") ?? existing?.Subtitle ?? "",
                DiscountText = body.GetStringValue("discountText") ?? existing?.DiscountText ?? "",
                PromoCode = NormalizeCode(body.GetStringValue("promoCode") ?? existing?.PromoCode ?? ""),
                CtaLabel = body.GetStringValue("ctaLabel") ?? existing?.CtaLabel ?? "Shop Sale",
                CtaLink = body.GetStringValue("ctaLink") ?? existing?.CtaLink ?? "/shop",
                Image = body.GetStringValue("image") ?? existing?.Image ?? "",
                StartsAt = NormalizeOptionalDate(body.GetStringValue("startsAt") ?? existing?.StartsAt),
                EndsAt = NormalizeOptionalDate(body.GetStringValue("endsAt") ?? existing?.EndsAt),
                IsActive = body.GetBoolValue("isActive") ?? existing?.IsActive ?? false,
                Priority = body.GetIntValue("priority") ?? existing?.Priority ?? 1,
                CreatedAt = existing?.CreatedAt ?? DateTimeOffset.UtcNow,
                UpdatedAt = DateTimeOffset.UtcNow
            };

            if (banner.IsActive)
            {
                foreach (var item in SaleBanners)
                {
                    item.IsActive = false;
                    item.UpdatedAt = DateTimeOffset.UtcNow;
                }
            }

            if (existing is null)
            {
                SaleBanners.Insert(0, banner);
            }
            else
            {
                var index = SaleBanners.FindIndex(item => item.Id == existing.Id);
                if (index >= 0)
                {
                    SaleBanners[index] = banner;
                }
            }

            AddActivity(existing is null ? "created" : "updated", "sale-banner", banner.Id, $"{(existing is null ? "Created" : "Updated")} sale banner {banner.Title}");
            return banner;
        }
    }

    public ShippingSetting SaveShipping(JsonElement body)
    {
        lock (_gate)
        {
            ShippingSetting = new ShippingSetting
            {
                Id = body.GetStringValue("_id") ?? ShippingSetting.Id,
                Name = body.GetStringValue("name") ?? ShippingSetting.Name,
                BaseRate = body.GetDecimalValue("baseRate") ?? ShippingSetting.BaseRate,
                FreeShippingThreshold = body.GetDecimalValue("freeShippingThreshold") ?? ShippingSetting.FreeShippingThreshold,
                TaxRate = body.GetDecimalValue("taxRate") ?? ShippingSetting.TaxRate,
                EstimatedDays = body.GetStringValue("estimatedDays") ?? ShippingSetting.EstimatedDays,
                IsDefault = true,
                UpdatedAt = DateTimeOffset.UtcNow
            };

            AddActivity("updated", "shipping-setting", ShippingSetting.Id, "Updated shipping and tax settings");
            return ShippingSetting;
        }
    }

    public (bool Valid, string Message, Coupon? Coupon, decimal Discount) ValidateCoupon(string? code, decimal subtotal)
    {
        var coupon = Coupons.FirstOrDefault(item => item.Code == NormalizeCode(code));
        if (coupon is null || !coupon.IsActive)
        {
            return (false, "Coupon is not active.", null, 0);
        }

        var now = DateTimeOffset.UtcNow;
        if (TryParseDate(coupon.StartsAt, out var startsAt) && startsAt > now)
        {
            return (false, "Coupon has not started yet.", coupon, 0);
        }

        if (TryParseDate(coupon.EndsAt, out var endsAt) && endsAt < now)
        {
            return (false, "Coupon has expired.", coupon, 0);
        }

        if (coupon.UsageLimit > 0 && coupon.UsedCount >= coupon.UsageLimit)
        {
            return (false, "Coupon usage limit reached.", coupon, 0);
        }

        if (subtotal < coupon.MinSubtotal)
        {
            return (false, $"Minimum subtotal is {coupon.MinSubtotal}.", coupon, 0);
        }

        return (true, "Coupon applied.", coupon, GetCouponDiscount(coupon, subtotal));
    }

    public Order CreateOrder(User user, JsonElement body)
    {
        lock (_gate)
        {
            if (!body.TryGetProperty("items", out var requestItems) || requestItems.ValueKind != JsonValueKind.Array || requestItems.GetArrayLength() == 0)
            {
                throw new InvalidOperationException("No order items were provided.");
            }

            if (!body.TryGetProperty("shippingAddress", out var shippingBody) || shippingBody.ValueKind != JsonValueKind.Object)
            {
                throw new InvalidOperationException("A shipping address is required.");
            }

            var shipping = new ShippingAddress
            {
                FullName = shippingBody.GetStringValue("fullName") ?? "",
                Email = shippingBody.GetStringValue("email") ?? user.Email,
                Phone = shippingBody.GetStringValue("phone") ?? "",
                Street = shippingBody.GetStringValue("street") ?? "",
                City = shippingBody.GetStringValue("city") ?? "",
                PostalCode = shippingBody.GetStringValue("postalCode") ?? "",
                Country = shippingBody.GetStringValue("country") ?? ""
            };

            if (new[] { shipping.FullName, shipping.Phone, shipping.Street, shipping.City, shipping.PostalCode, shipping.Country }.Any(string.IsNullOrWhiteSpace))
            {
                throw new InvalidOperationException("Complete shipping address details are required.");
            }

            var orderItems = new List<OrderItem>();
            foreach (var item in requestItems.EnumerateArray())
            {
                var productId = ReadProductId(item);
                var product = FindProduct(productId) ?? throw new InvalidOperationException("One or more products no longer exist.");
                var quantity = Math.Max(item.GetIntValue("quantity") ?? 1, 1);

                if (product.CountInStock < quantity)
                {
                    throw new InvalidOperationException($"{product.Name} has only {product.CountInStock} items in stock.");
                }

                orderItems.Add(new OrderItem
                {
                    ProductId = product.Id,
                    Name = product.Name,
                    Image = product.Images.FirstOrDefault()?.Url,
                    CostPrice = product.CostPrice,
                    Price = product.Price,
                    Quantity = quantity,
                    Size = item.GetStringValue("size"),
                    Color = item.GetStringValue("color")
                });
            }

            var itemsPrice = orderItems.Sum(item => item.Price * item.Quantity);
            Coupon? coupon = null;
            var couponCode = body.GetStringValue("couponCode");
            if (!string.IsNullOrWhiteSpace(couponCode))
            {
                var validation = ValidateCoupon(couponCode, itemsPrice);
                if (!validation.Valid)
                {
                    throw new InvalidOperationException(validation.Message);
                }

                coupon = validation.Coupon;
                coupon!.UsedCount += 1;
                coupon.UpdatedAt = DateTimeOffset.UtcNow;
            }

            var totals = CalculateTotals(orderItems, coupon);
            var now = DateTimeOffset.UtcNow;
            var sequence = ++_orderSequence;
            var order = new Order
            {
                Id = NewId("order"),
                OrderNumber = $"MS-{sequence}",
                InvoiceNumber = $"INV-MS-{sequence}",
                UserId = user.Id,
                User = ToSummary(user),
                Items = orderItems,
                ShippingAddress = shipping,
                PaymentMethod = body.GetStringValue("paymentMethod") ?? "Cash on Delivery",
                CouponCode = coupon?.Code,
                CouponName = coupon?.Name,
                ItemsPrice = totals.ItemsPrice,
                DiscountPrice = totals.DiscountPrice,
                ShippingPrice = totals.ShippingPrice,
                TaxPrice = totals.TaxPrice,
                TotalPrice = totals.TotalPrice,
                Status = "pending",
                StatusHistory =
                [
                    new StatusHistoryItem
                    {
                        Status = "pending",
                        Note = "Order received",
                        ChangedAt = now,
                        ChangedBy = user.Id
                    }
                ],
                CreatedAt = now,
                UpdatedAt = now
            };

            foreach (var item in orderItems)
            {
                var product = FindProduct(item.ProductId);
                if (product is not null)
                {
                    product.CountInStock -= item.Quantity;
                    product.UpdatedAt = now;
                }
            }

            Orders.Insert(0, order);
            QueueNotification("order_placed", shipping.Email, $"Order received {order.OrderNumber}", $"Your order total is {order.TotalPrice}. We will update you as it moves through fulfillment.");
            return order;
        }
    }

    public Order MarkOrderPaid(Order order, User user, string? provider, string? transactionId)
    {
        lock (_gate)
        {
            var now = DateTimeOffset.UtcNow;
            order.IsPaid = true;
            order.PaidAt = now;
            order.Status = "paid";
            order.UpdatedAt = now;
            order.PaymentResult = new Dictionary<string, object?>
            {
                ["provider"] = string.IsNullOrWhiteSpace(provider) ? "Manual" : provider,
                ["transactionId"] = string.IsNullOrWhiteSpace(transactionId) ? $"manual-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}" : transactionId,
                ["status"] = "paid",
                ["paidAt"] = now
            };
            order.StatusHistory.Add(new StatusHistoryItem
            {
                Status = "paid",
                Note = "Payment confirmed",
                ChangedAt = now,
                ChangedBy = user.Id
            });
            QueueNotification("payment_confirmed", order.ShippingAddress.Email, $"Payment confirmed {order.OrderNumber}", "Your payment has been confirmed.");
            return order;
        }
    }

    public Order UpdateOrderStatus(Order order, string status, User admin)
    {
        lock (_gate)
        {
            var now = DateTimeOffset.UtcNow;
            order.Status = status;
            order.UpdatedAt = now;
            if (status == "paid")
            {
                order.IsPaid = true;
                order.PaidAt ??= now;
            }
            if (status == "delivered")
            {
                order.DeliveredAt = now;
            }

            order.StatusHistory.Add(new StatusHistoryItem
            {
                Status = status,
                Note = $"Admin marked order as {status}",
                ChangedAt = now,
                ChangedBy = admin.Id
            });
            AddActivity("updated", "order", order.Id, $"Updated {order.OrderNumber} to {status}", admin.Email);
            return order;
        }
    }

    public ReturnRequest CreateReturn(User user, JsonElement body)
    {
        lock (_gate)
        {
            var orderId = body.GetStringValue("orderId");
            var order = Orders.FirstOrDefault(item => item.Id == orderId) ?? throw new InvalidOperationException("Order not found.");
            var now = DateTimeOffset.UtcNow;
            var returnRequest = new ReturnRequest
            {
                Id = NewId("return"),
                OrderId = order.Id,
                OrderNumber = order.OrderNumber,
                CustomerId = user.Id,
                CustomerName = user.Name,
                CustomerEmail = user.Email,
                Items = order.Items,
                Reason = body.GetStringValue("reason") ?? "Customer requested a return.",
                RefundAmount = body.GetDecimalValue("refundAmount") ?? order.ItemsPrice,
                Status = "requested",
                CreatedAt = now,
                UpdatedAt = now
            };

            order.ReturnStatus = "requested";
            order.UpdatedAt = now;
            Returns.Insert(0, returnRequest);
            QueueNotification("return_requested", user.Email, $"Return request received for {order.OrderNumber}", "Your return request has been received and is awaiting review.");
            return returnRequest;
        }
    }

    public ReturnRequest UpdateReturn(ReturnRequest returnRequest, JsonElement body, User admin)
    {
        lock (_gate)
        {
            var status = body.GetStringValue("status") ?? returnRequest.Status;
            returnRequest.Status = status;
            returnRequest.UpdatedAt = DateTimeOffset.UtcNow;
            var order = Orders.FirstOrDefault(item => item.Id == returnRequest.OrderId);
            if (order is not null)
            {
                order.ReturnStatus = status;
                order.UpdatedAt = returnRequest.UpdatedAt;
            }

            AddActivity("updated", "return-request", returnRequest.Id, $"Updated return {returnRequest.OrderNumber} to {status}", admin.Email);
            return returnRequest;
        }
    }

    public Review SaveReview(Product product, User user, JsonElement body)
    {
        lock (_gate)
        {
            var review = Reviews.FirstOrDefault(item => item.ProductId == product.Id && item.User?.Id == user.Id);
            if (review is null)
            {
                review = new Review
                {
                    Id = NewId("review"),
                    ProductId = product.Id,
                    User = ToSummary(user),
                    CreatedAt = DateTimeOffset.UtcNow
                };
                Reviews.Insert(0, review);
            }

            review.Rating = body.GetDecimalValue("rating") ?? review.Rating;
            review.Comment = body.GetStringValue("comment") ?? review.Comment;
            UpdateProductRating(product.Id);
            return review;
        }
    }

    public IEnumerable<Review> GetReviewsForProduct(string productId)
    {
        var productReviews = Reviews
            .Where(review => review.ProductId == productId)
            .OrderByDescending(review => review.CreatedAt)
            .ToList();

        return productReviews.Count > 0 ? productReviews : Reviews.Take(2);
    }

    public void DeleteProduct(Product product)
    {
        lock (_gate)
        {
            Products.Remove(product);
            AddActivity("deleted", "product", product.Id, $"Deleted product {product.Name}");
        }
    }

    public void DeleteCategory(Category category)
    {
        lock (_gate)
        {
            Categories.Remove(category);
            AddActivity("deleted", "category", category.Id, $"Deleted category {category.Name}");
        }
    }

    public void DeleteCoupon(Coupon coupon)
    {
        lock (_gate)
        {
            Coupons.Remove(coupon);
            AddActivity("deleted", "coupon", coupon.Id, $"Deleted coupon {coupon.Code}");
        }
    }

    public void DeleteSaleBanner(SaleBanner banner)
    {
        lock (_gate)
        {
            SaleBanners.Remove(banner);
            AddActivity("deleted", "sale-banner", banner.Id, $"Deleted sale banner {banner.Title}");
        }
    }

    public void DeleteReview(Review review)
    {
        lock (_gate)
        {
            Reviews.Remove(review);
            UpdateProductRating(review.ProductId);
        }
    }

    public void AddActivity(string action, string entity, string entityId, string summary, string adminEmail = "admin@modernstore.dev")
    {
        Activities.Insert(0, new AdminActivity
        {
            Id = NewId("activity"),
            Action = action,
            Entity = entity,
            EntityId = entityId,
            Summary = summary,
            AdminEmail = adminEmail,
            CreatedAt = DateTimeOffset.UtcNow
        });

        if (Activities.Count > 150)
        {
            Activities = Activities.Take(150).ToList();
        }
    }

    public void QueueNotification(string type, string recipient, string subject, string message)
    {
        Notifications.Insert(0, new NotificationLog
        {
            Id = NewId("notification"),
            Type = type,
            Recipient = recipient,
            Subject = subject,
            Message = message,
            Status = "queued",
            CreatedAt = DateTimeOffset.UtcNow
        });

        if (Notifications.Count > 150)
        {
            Notifications = Notifications.Take(150).ToList();
        }
    }

    public static string NormalizeCode(string? code) => (code ?? "").Trim().ToUpperInvariant();

    public static string Slugify(string value)
    {
        var lower = value.Trim().ToLowerInvariant();
        var slug = Regex.Replace(lower, "[^a-z0-9]+", "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? $"item-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}" : slug;
    }

    public static string NewId(string prefix) => $"{prefix}-{Guid.NewGuid():N}"[..Math.Min(prefix.Length + 13, prefix.Length + 33)];

    public static UserSummary ToSummary(User user) => new()
    {
        Id = user.Id,
        Name = user.Name,
        Email = user.Email
    };

    private void LoadSeedData(string contentRoot)
    {
        var seedFile = Path.Combine(contentRoot, "Data", "seed-data.json");
        if (!File.Exists(seedFile))
        {
            return;
        }

        var json = File.ReadAllText(seedFile);
        var seed = JsonSerializer.Deserialize<SeedFile>(json, JsonOptions);
        Categories = seed?.Categories ?? [];
        Products = seed?.Products ?? [];
        Reviews = seed?.Reviews ?? [];
        Orders = seed?.DemoOrders ?? [];
        Coupons = seed?.Coupons ?? [];
        SaleBanners = seed?.SaleBanners ?? [];
        ShippingSetting = seed?.ShippingSetting ?? new ShippingSetting();
    }

    private void EnsureUsers()
    {
        var admin = Users.FirstOrDefault(user => user.Email == "admin@modernstore.dev");
        if (admin is null)
        {
            admin = new User
            {
                Id = "demo-admin",
                Name = "Store Admin",
                Email = "admin@modernstore.dev",
                Password = "Admin1234!",
                Role = "admin"
            };
            Users.Add(admin);
        }

        var customer = Users.FirstOrDefault(user => user.Email == "user@modernstore.dev");
        if (customer is null)
        {
            customer = new User
            {
                Id = "demo-user",
                Name = "Alex Morgan",
                Email = "user@modernstore.dev",
                Password = "User1234!",
                Role = "user"
            };
            Users.Add(customer);
        }
    }

    private void NormalizeData()
    {
        for (var index = 0; index < Categories.Count; index++)
        {
            var category = Categories[index];
            category.Id = string.IsNullOrWhiteSpace(category.Id) ? NewId("cat") : category.Id;
            category.Slug = string.IsNullOrWhiteSpace(category.Slug) ? Slugify(category.Name) : category.Slug;
            category.DepartmentSlug = string.IsNullOrWhiteSpace(category.DepartmentSlug) ? Slugify(category.Department) : category.DepartmentSlug;
        }

        for (var index = 0; index < Products.Count; index++)
        {
            var product = Products[index];
            product.Id = string.IsNullOrWhiteSpace(product.Id) ? NewId("prod") : product.Id;
            product.Slug = string.IsNullOrWhiteSpace(product.Slug) ? Slugify(product.Name) : product.Slug;
            product.Status = string.IsNullOrWhiteSpace(product.Status) ? "active" : product.Status;
            product.Category = FindCategory(product.Category?.Id) ?? FindCategory(product.Category?.Slug) ?? product.Category ?? Categories.FirstOrDefault();
            product.Tags ??= [];
            product.Colors ??= [];
            product.Sizes ??= [];
            product.Images ??= [];
            product.Variants ??= [];
            product.Sku ??= product.Slug.ToUpperInvariant();

            if (product.CostPrice <= 0 && product.Price > 0)
            {
                product.CostPrice = Math.Round(product.Price * 0.58m, 2);
            }

            if (product.Images.Count == 0)
            {
                product.Images.Add(new ImageAsset
                {
                    Url = product.Category?.Image ?? DefaultCategoryImage,
                    Alt = product.Name
                });
            }
        }

        if (Reviews.Count == 0 && Products.Count > 0)
        {
            Reviews.AddRange([
                new Review
                {
                    Id = "rev-1",
                    ProductId = Products[0].Id,
                    User = new UserSummary { Id = "customer-hamza", Name = "Hamza Ali", Email = "hamza@example.com" },
                    Rating = 5,
                    Comment = "The fit is clean, the fabric feels premium, and the product matched the photos."
                },
                new Review
                {
                    Id = "rev-2",
                    ProductId = Products[0].Id,
                    User = new UserSummary { Id = "customer-daniel", Name = "Daniel Ross", Email = "daniel@example.com" },
                    Rating = 4,
                    Comment = "Good stitching, true sizing, and the delivery experience was smooth."
                }
            ]);
        }

        foreach (var review in Reviews.Where(review => string.IsNullOrWhiteSpace(review.ProductId)))
        {
            review.ProductId = Products.FirstOrDefault()?.Id ?? "";
        }

        foreach (var user in Users)
        {
            if (user.Role == "user" && user.Wishlist.Count == 0)
            {
                user.Wishlist = Products.Take(3).ToList();
            }
        }

        for (var index = 0; index < Orders.Count; index++)
        {
            var order = Orders[index];
            order.Id = string.IsNullOrWhiteSpace(order.Id) ? $"order-{1001 + index}" : order.Id;
            order.OrderNumber = string.IsNullOrWhiteSpace(order.OrderNumber) ? $"MS-{1001 + index}" : order.OrderNumber;
            order.InvoiceNumber = string.IsNullOrWhiteSpace(order.InvoiceNumber) ? $"INV-{order.OrderNumber}" : order.InvoiceNumber;
            order.User ??= new UserSummary { Id = "demo-user", Name = order.ShippingAddress.FullName, Email = order.ShippingAddress.Email };
            order.UserId = string.IsNullOrWhiteSpace(order.UserId) ? order.User.Id : order.UserId;
            order.PaymentMethod = string.IsNullOrWhiteSpace(order.PaymentMethod) ? "Cash on Delivery" : order.PaymentMethod;
            order.ReturnStatus = string.IsNullOrWhiteSpace(order.ReturnStatus) ? "none" : order.ReturnStatus;
            order.StatusHistory ??= [];

            if (order.ItemsPrice <= 0)
            {
                order.ItemsPrice = order.Items.Sum(item => item.Price * item.Quantity);
            }

            if (order.TotalPrice <= 0)
            {
                var totals = CalculateTotals(order.Items, null);
                order.ItemsPrice = totals.ItemsPrice;
                order.ShippingPrice = totals.ShippingPrice;
                order.TaxPrice = totals.TaxPrice;
                order.TotalPrice = totals.TotalPrice;
            }
        }

        Coupons = Coupons.Count > 0 ? Coupons : [
            new Coupon
            {
                Id = "coupon-summer35",
                Code = "SUMMER35",
                Name = "Summer Menswear Sale",
                Type = "percent",
                Value = 35,
                MinSubtotal = 120,
                MaxDiscount = 90,
                IsActive = true,
                UsageLimit = 250
            }
        ];

        foreach (var coupon in Coupons)
        {
            coupon.Code = NormalizeCode(coupon.Code);
            coupon.Id = string.IsNullOrWhiteSpace(coupon.Id) ? NewId("coupon") : coupon.Id;
        }

        foreach (var banner in SaleBanners)
        {
            banner.Id = string.IsNullOrWhiteSpace(banner.Id) ? NewId("sale") : banner.Id;
        }

        if (SaleBanners.Count == 0)
        {
            SaleBanners.Add(new SaleBanner
            {
                Id = "sale-summer-edit",
                EventType = "Summer Sale",
                Title = "Summer Sale",
                Subtitle = "Lightweight shirts, polos, chinos, sneakers, and warm-weather accessories.",
                DiscountText = "Up to 35% off",
                PromoCode = "SUMMER35",
                CtaLabel = "Shop Summer",
                CtaLink = "/shop?search=summer",
                Image = "https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=1400&q=85",
                IsActive = true,
                Priority = 1
            });
        }

        Activities.Add(new AdminActivity
        {
            Id = "activity-dotnet",
            Action = "started",
            Entity = "api",
            EntityId = "dotnet-backend",
            Summary = "Started .NET storefront API with seeded demo data",
            AdminEmail = "system",
            CreatedAt = DateTimeOffset.UtcNow
        });
    }

    private Product BuildProduct(JsonElement body, Product? existing)
    {
        var name = body.GetStringValue("name") ?? existing?.Name ?? "New product";
        var category = ResolveProductCategory(body, existing);
        var images = body.GetImages("images") ?? existing?.Images ?? [];
        if (images.Count == 0)
        {
            images.Add(new ImageAsset
            {
                Url = category?.Image ?? DefaultCategoryImage,
                Alt = name
            });
        }

        return new Product
        {
            Id = existing?.Id ?? NewId("prod"),
            Name = name,
            Slug = body.GetStringValue("slug") ?? existing?.Slug ?? Slugify(name),
            Description = body.GetStringValue("description") ?? existing?.Description ?? "",
            Brand = body.GetStringValue("brand") ?? existing?.Brand ?? "Modern Store",
            Sku = body.GetStringValue("sku") ?? existing?.Sku ?? Slugify(name).ToUpperInvariant(),
            Category = category,
            CostPrice = body.GetDecimalValue("costPrice") ?? existing?.CostPrice ?? 0,
            Price = body.GetDecimalValue("price") ?? existing?.Price ?? 0,
            OriginalPrice = body.GetDecimalValue("originalPrice") ?? existing?.OriginalPrice ?? 0,
            Images = images,
            Variants = body.GetVariants("variants") ?? existing?.Variants ?? [],
            CountInStock = body.GetIntValue("countInStock") ?? existing?.CountInStock ?? 0,
            Rating = existing?.Rating ?? body.GetDecimalValue("rating") ?? 0,
            NumReviews = existing?.NumReviews ?? body.GetIntValue("numReviews") ?? 0,
            Tags = body.GetStringList("tags") ?? existing?.Tags ?? [],
            Colors = body.GetStringList("colors") ?? existing?.Colors ?? [],
            Sizes = body.GetStringList("sizes") ?? existing?.Sizes ?? [],
            Featured = body.GetBoolValue("featured") ?? existing?.Featured ?? false,
            Status = body.GetStringValue("status") ?? existing?.Status ?? "active",
            CreatedAt = existing?.CreatedAt ?? DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };
    }

    private Category? ResolveProductCategory(JsonElement body, Product? existing)
    {
        if (!body.TryGetProperty("category", out var categoryProperty))
        {
            return existing?.Category ?? Categories.FirstOrDefault();
        }

        if (categoryProperty.ValueKind == JsonValueKind.String)
        {
            return FindCategory(categoryProperty.GetString()) ?? existing?.Category ?? Categories.FirstOrDefault();
        }

        if (categoryProperty.ValueKind == JsonValueKind.Object)
        {
            var incoming = categoryProperty.Deserialize<Category>(JsonOptions);
            if (incoming is not null)
            {
                return FindCategory(incoming.Id) ?? FindCategory(incoming.Slug) ?? incoming;
            }
        }

        return existing?.Category ?? Categories.FirstOrDefault();
    }

    private (decimal ItemsPrice, decimal DiscountPrice, decimal ShippingPrice, decimal TaxPrice, decimal TotalPrice) CalculateTotals(IEnumerable<OrderItem> items, Coupon? coupon)
    {
        var itemsPrice = Math.Round(items.Sum(item => item.Price * item.Quantity), 2);
        var discountPrice = GetCouponDiscount(coupon, itemsPrice);
        var discountedSubtotal = Math.Max(itemsPrice - discountPrice, 0);
        var shippingPrice = discountedSubtotal == 0 || discountedSubtotal >= ShippingSetting.FreeShippingThreshold ? 0 : ShippingSetting.BaseRate;
        var taxPrice = Math.Round(discountedSubtotal * ShippingSetting.TaxRate, 2);
        var totalPrice = Math.Round(discountedSubtotal + shippingPrice + taxPrice, 2);
        return (itemsPrice, discountPrice, shippingPrice, taxPrice, totalPrice);
    }

    private static decimal GetCouponDiscount(Coupon? coupon, decimal subtotal)
    {
        if (coupon is null || subtotal <= 0)
        {
            return 0;
        }

        var rawDiscount = coupon.Type == "fixed" ? coupon.Value : subtotal * coupon.Value / 100;
        var limitedDiscount = coupon.MaxDiscount > 0 ? Math.Min(rawDiscount, coupon.MaxDiscount) : rawDiscount;
        return Math.Round(Math.Min(limitedDiscount, subtotal), 2);
    }

    private static string ReadProductId(JsonElement item)
    {
        if (item.TryGetProperty("product", out var productProperty))
        {
            if (productProperty.ValueKind == JsonValueKind.String)
            {
                return productProperty.GetString() ?? "";
            }

            if (productProperty.ValueKind == JsonValueKind.Object && productProperty.TryGetProperty("_id", out var idProperty))
            {
                return idProperty.GetString() ?? "";
            }
        }

        return item.GetStringValue("productId") ?? "";
    }

    private void UpdateProductRating(string productId)
    {
        var product = FindProduct(productId);
        if (product is null)
        {
            return;
        }

        var productReviews = Reviews.Where(review => review.ProductId == productId).ToList();
        product.NumReviews = productReviews.Count;
        product.Rating = productReviews.Count == 0 ? 0 : Math.Round(productReviews.Average(review => review.Rating), 1);
        product.UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static bool TryParseDate(string? value, out DateTimeOffset result) =>
        DateTimeOffset.TryParse(value, out result);

    private static string? NormalizeOptionalDate(string? value) => string.IsNullOrWhiteSpace(value) ? "" : value;

    private static string EncodeTokenPayload(string value)
    {
        var bytes = Encoding.UTF8.GetBytes(value);
        return Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    private static string DecodeTokenPayload(string payload)
    {
        try
        {
            var base64 = payload.Replace('-', '+').Replace('_', '/');
            switch (base64.Length % 4)
            {
                case 2:
                    base64 += "==";
                    break;
                case 3:
                    base64 += "=";
                    break;
            }

            return Encoding.UTF8.GetString(Convert.FromBase64String(base64));
        }
        catch
        {
            return "";
        }
    }

    private const string DefaultCategoryImage = "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1200&q=80";

    private sealed class SeedFile
    {
        public List<Category>? Categories { get; set; }
        public List<Product>? Products { get; set; }
        public List<Review>? Reviews { get; set; }
        public List<Order>? DemoOrders { get; set; }
        public List<Coupon>? Coupons { get; set; }
        public ShippingSetting? ShippingSetting { get; set; }
        public List<SaleBanner>? SaleBanners { get; set; }
    }
}
