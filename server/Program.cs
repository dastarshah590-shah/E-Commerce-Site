using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using ModernStore.Api;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5001";

builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
builder.Services.AddSingleton<StoreState>();
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = StoreState.JsonOptions.PropertyNamingPolicy;
    options.SerializerOptions.DefaultIgnoreCondition = StoreState.JsonOptions.DefaultIgnoreCondition;
    options.SerializerOptions.PropertyNameCaseInsensitive = true;
});
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .SetIsOriginAllowed(_ => true)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseCors();

app.MapGet("/", () => Results.Ok(new
{
    name = "Modern Store .NET E-Commerce API",
    status = "healthy"
}));

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "healthy",
    service = "modern-menswear-store-dotnet-api",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapPost("/api/auth/register", (JsonElement body, StoreState store) =>
{
    var name = body.GetStringValue("name");
    var email = body.GetStringValue("email")?.Trim().ToLowerInvariant();
    var password = body.GetStringValue("password");

    if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
    {
        return BadRequest("Name, email, and password are required.");
    }

    if (!IsValidEmail(email))
    {
        return BadRequest("A valid email address is required.");
    }

    if (password.Length < 8)
    {
        return BadRequest("Password must be at least 8 characters.");
    }

    if (store.Users.Any(user => user.Email.Equals(email, StringComparison.OrdinalIgnoreCase)))
    {
        return Results.Json(new { message = "An account with this email already exists." }, statusCode: StatusCodes.Status409Conflict);
    }

    var createdUser = store.RegisterUser(name, email, password);
    return Results.Created("/api/auth/me", new { token = store.CreateToken(createdUser), user = createdUser });
});

app.MapPost("/api/auth/login", (JsonElement body, StoreState store) =>
{
    var email = body.GetStringValue("email")?.Trim().ToLowerInvariant();
    var password = body.GetStringValue("password");

    if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
    {
        return BadRequest("Email and password are required.");
    }

    if (!IsValidEmail(email))
    {
        return BadRequest("A valid email address is required.");
    }

    var user = store.Users.FirstOrDefault(item => item.Email.Equals(email, StringComparison.OrdinalIgnoreCase));
    if (user is null || user.Password != password)
    {
        return Results.Json(new { message = "Invalid email or password." }, statusCode: StatusCodes.Status401Unauthorized);
    }

    return Results.Ok(new { token = store.CreateToken(user), user });
});

app.MapGet("/api/auth/me", (HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    return user is null ? Unauthorized() : Results.Ok(user);
});

app.MapPatch("/api/auth/profile", (HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    user.Name = body.GetStringValue("name") ?? user.Name;
    user.Email = body.GetStringValue("email")?.Trim().ToLowerInvariant() ?? user.Email;
    user.Avatar = body.GetStringValue("avatar") ?? user.Avatar;
    return Results.Ok(user);
});

app.MapPatch("/api/auth/wishlist/{productId}", (string productId, HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var product = store.FindProduct(productId);
    if (product is null) return NotFound("Product not found.");

    var exists = user.Wishlist.Any(item => item.Id == product.Id);
    user.Wishlist = exists
        ? user.Wishlist.Where(item => item.Id != product.Id).ToList()
        : [.. user.Wishlist, product];

    return Results.Ok(new
    {
        message = exists ? "Removed from wishlist." : "Added to wishlist.",
        wishlist = user.Wishlist
    });
});

app.MapGet("/api/categories", (StoreState store) =>
    Results.Ok(store.Categories.OrderBy(category => category.Name)));

app.MapPost("/api/categories", (HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var category = store.SaveCategory(body);
    return Results.Created($"/api/categories/{category.Id}", category);
});

app.MapPatch("/api/categories/{id}", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var existing = store.FindCategory(id);
    if (existing is null) return NotFound("Category not found.");
    return Results.Ok(store.SaveCategory(body, existing));
});

app.MapDelete("/api/categories/{id}", (string id, HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var category = store.FindCategory(id);
    if (category is null) return NotFound("Category not found.");
    store.DeleteCategory(category);
    return Results.Ok(new { message = "Category deleted." });
});

app.MapGet("/api/products", (string? search, string? category, decimal? minPrice, decimal? maxPrice, string? sort, int? page, int? limit, StoreState store) =>
{
    var currentPage = Math.Max(page ?? 1, 1);
    var pageSize = Math.Clamp(limit ?? 12, 1, 200);
    var query = store.QueryProducts(search, category, minPrice, maxPrice, sort).ToList();
    var products = query.Skip((currentPage - 1) * pageSize).Take(pageSize).ToList();

    return Results.Ok(new
    {
        products,
        pagination = new
        {
            page = currentPage,
            pages = (int)Math.Ceiling(query.Count / (double)pageSize),
            total = query.Count
        }
    });
});

app.MapGet("/api/products/featured", (StoreState store) =>
    Results.Ok(store.Products
        .Where(product => product.Featured && product.Status.Equals("active", StringComparison.OrdinalIgnoreCase))
        .OrderByDescending(product => product.CreatedAt)
        .Take(8)));

app.MapGet("/api/products/admin/all", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(new { products = store.Products.OrderByDescending(product => product.UpdatedAt).Take(500) });
});

app.MapGet("/api/products/{slug}", (string slug, StoreState store) =>
{
    var product = store.FindProduct(slug);
    return product is null
        ? NotFound("Product not found.")
        : Results.Ok(new { product, reviews = store.GetReviewsForProduct(product.Id) });
});

app.MapPost("/api/products", (HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var product = store.SaveProduct(body);
    return Results.Created($"/api/products/{product.Slug}", product);
});

app.MapPatch("/api/products/{id}", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var existing = store.FindProduct(id);
    if (existing is null) return NotFound("Product not found.");
    return Results.Ok(store.SaveProduct(body, existing));
});

app.MapDelete("/api/products/{id}", (string id, HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var product = store.FindProduct(id);
    if (product is null) return NotFound("Product not found.");
    store.DeleteProduct(product);
    return Results.Ok(new { message = "Product deleted." });
});

app.MapPost("/api/coupons/validate", (JsonElement body, StoreState store) =>
{
    var subtotal = body.GetDecimalValue("subtotal") ?? 0;
    var validation = store.ValidateCoupon(body.GetStringValue("code"), subtotal);

    if (!validation.Valid)
    {
        return Results.Json(new { valid = false, message = validation.Message }, statusCode: StatusCodes.Status400BadRequest);
    }

    return Results.Ok(new
    {
        valid = true,
        message = validation.Message,
        coupon = validation.Coupon,
        discount = validation.Discount
    });
});

app.MapGet("/api/coupons", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.Coupons.OrderByDescending(coupon => coupon.UpdatedAt).Take(200));
});

app.MapPost("/api/coupons", (HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var coupon = store.SaveCoupon(body);
    return Results.Created($"/api/coupons/{coupon.Id}", coupon);
});

app.MapPatch("/api/coupons/{id}", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var existing = store.Coupons.FirstOrDefault(coupon => coupon.Id == id);
    if (existing is null) return NotFound("Coupon not found.");
    return Results.Ok(store.SaveCoupon(body, existing));
});

app.MapDelete("/api/coupons/{id}", (string id, HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var coupon = store.Coupons.FirstOrDefault(item => item.Id == id);
    if (coupon is null) return NotFound("Coupon not found.");
    store.DeleteCoupon(coupon);
    return Results.Ok(new { message = "Coupon deleted." });
});

app.MapGet("/api/settings/shipping", (StoreState store) => Results.Ok(store.ShippingSetting));

app.MapPatch("/api/settings/shipping", (HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null ? ForbiddenOrUnauthorized(context, store) : Results.Ok(store.SaveShipping(body));
});

app.MapGet("/api/sale-banners/active", (StoreState store) =>
{
    var now = DateTimeOffset.UtcNow;
    var banner = store.SaleBanners
        .Where(banner => banner.IsActive && IsLiveWindow(banner.StartsAt, banner.EndsAt, now))
        .OrderBy(banner => banner.Priority)
        .ThenByDescending(banner => banner.UpdatedAt)
        .FirstOrDefault();

    return Results.Ok(banner);
});

app.MapGet("/api/sale-banners", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.SaleBanners.OrderByDescending(banner => banner.IsActive).ThenBy(banner => banner.Priority));
});

app.MapPost("/api/sale-banners", (HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var banner = store.SaveSaleBanner(body);
    return Results.Created($"/api/sale-banners/{banner.Id}", banner);
});

app.MapPatch("/api/sale-banners/{id}", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var existing = store.SaleBanners.FirstOrDefault(banner => banner.Id == id);
    if (existing is null) return NotFound("Sale banner not found.");
    return Results.Ok(store.SaveSaleBanner(body, existing));
});

app.MapDelete("/api/sale-banners/{id}", (string id, HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var banner = store.SaleBanners.FirstOrDefault(item => item.Id == id);
    if (banner is null) return NotFound("Sale banner not found.");
    store.DeleteSaleBanner(banner);
    return Results.Ok(new { message = "Sale banner deleted." });
});

app.MapGet("/api/payments/config", () => Results.Ok(new
{
    stripePublishableKey = "",
    stripeEnabled = false,
    supportedMethods = new[] { "Cash on Delivery", "Bank Transfer", "Card" }
}));

app.MapPost("/api/payments/intent", (HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var amount = body.GetDecimalValue("amount") ?? 0;
    if (amount <= 0) return BadRequest("A valid payment amount is required.");

    var currency = (body.GetStringValue("currency") ?? Environment.GetEnvironmentVariable("STRIPE_CURRENCY") ?? "usd").ToLowerInvariant();
    var stamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
    return Results.Ok(new
    {
        provider = "demo",
        clientSecret = $"demo-payment-{stamp}",
        paymentIntentId = $"demo-pi-{stamp}",
        amount,
        currency,
        message = "Demo payment intent created. Add a Stripe integration for live card charging."
    });
});

app.MapPost("/api/payments/webhook", () => Results.Ok(new { received = true, mode = "demo" }));

app.MapPost("/api/orders", (HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    try
    {
        var order = store.CreateOrder(user, body);
        return Results.Created($"/api/orders/{order.Id}", order);
    }
    catch (InvalidOperationException error)
    {
        return BadRequest(error.Message);
    }
});

app.MapGet("/api/orders/mine", (HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    return user is null
        ? Unauthorized()
        : Results.Ok(store.Orders.Where(order => order.UserId == user.Id || order.User?.Email == user.Email).OrderByDescending(order => order.CreatedAt));
});

app.MapGet("/api/orders", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.Orders.OrderByDescending(order => order.CreatedAt).Take(100));
});

app.MapGet("/api/orders/{id}/invoice", (string id, HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var order = store.Orders.FirstOrDefault(item => item.Id == id);
    if (order is null) return NotFound("Order not found.");
    if (!CanAccessOrder(user, order)) return Forbidden("You cannot view this invoice.");

    return Results.Ok(new
    {
        invoiceNumber = order.InvoiceNumber,
        orderNumber = order.OrderNumber,
        issuedAt = order.CreatedAt,
        seller = new { name = "Modern Store", email = "support@modernstore.dev" },
        billTo = new { name = order.ShippingAddress.FullName, email = order.ShippingAddress.Email, address = order.ShippingAddress },
        items = order.Items,
        totals = new
        {
            order.ItemsPrice,
            order.DiscountPrice,
            order.ShippingPrice,
            order.TaxPrice,
            order.TotalPrice
        },
        payment = new
        {
            method = order.PaymentMethod,
            status = order.IsPaid ? "paid" : "pending",
            result = order.PaymentResult
        }
    });
});

app.MapGet("/api/orders/{id}", (string id, HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var order = store.Orders.FirstOrDefault(item => item.Id == id);
    if (order is null) return NotFound("Order not found.");
    return CanAccessOrder(user, order) ? Results.Ok(order) : Forbidden("You cannot view this order.");
});

app.MapPatch("/api/orders/{id}/pay", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var order = store.Orders.FirstOrDefault(item => item.Id == id);
    if (order is null) return NotFound("Order not found.");
    if (!CanAccessOrder(user, order)) return Forbidden("You cannot update this order.");

    return Results.Ok(store.MarkOrderPaid(order, user, body.GetStringValue("provider"), body.GetStringValue("transactionId")));
});

app.MapPatch("/api/orders/{id}/status", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var order = store.Orders.FirstOrDefault(item => item.Id == id);
    if (order is null) return NotFound("Order not found.");

    var status = body.GetStringValue("status") ?? order.Status;
    return Results.Ok(store.UpdateOrderStatus(order, status, admin));
});

app.MapGet("/api/reviews/product/{productId}", (string productId, StoreState store) =>
    Results.Ok(store.GetReviewsForProduct(productId)));

app.MapPost("/api/reviews/product/{productId}", (string productId, HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var product = store.FindProduct(productId);
    if (product is null) return NotFound("Product not found.");

    return Results.Created($"/api/reviews/product/{product.Id}", store.SaveReview(product, user, body));
});

app.MapDelete("/api/reviews/{id}", (string id, HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    var review = store.Reviews.FirstOrDefault(item => item.Id == id);
    if (review is null) return NotFound("Review not found.");
    if (review.User?.Id != user.Id && user.Role != "admin") return Forbidden("You cannot delete this review.");

    store.DeleteReview(review);
    return Results.Ok(new { message = "Review deleted." });
});

app.MapPost("/api/returns", (HttpContext context, JsonElement body, StoreState store) =>
{
    var user = RequireUser(context, store);
    if (user is null) return Unauthorized();

    try
    {
        return Results.Created("/api/returns", store.CreateReturn(user, body));
    }
    catch (InvalidOperationException error)
    {
        return Results.Json(new { message = error.Message }, statusCode: error.Message == "Order not found." ? 404 : 400);
    }
});

app.MapGet("/api/returns/mine", (HttpContext context, StoreState store) =>
{
    var user = RequireUser(context, store);
    return user is null
        ? Unauthorized()
        : Results.Ok(store.Returns.Where(item => item.CustomerId == user.Id).OrderByDescending(item => item.CreatedAt));
});

app.MapGet("/api/returns", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.Returns.OrderByDescending(item => item.CreatedAt).Take(200));
});

app.MapPatch("/api/returns/{id}", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var returnRequest = store.Returns.FirstOrDefault(item => item.Id == id);
    if (returnRequest is null) return NotFound("Return request not found.");

    return Results.Ok(store.UpdateReturn(returnRequest, body, admin));
});

app.MapGet("/api/admin/stats", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    return Results.Ok(new
    {
        userCount = store.Users.Count,
        productCount = store.Products.Count,
        orderCount = store.Orders.Count,
        revenue = store.Orders.Sum(order => order.TotalPrice),
        lowStock = store.Products.Where(product => product.CountInStock <= 12).Take(8),
        recentOrders = store.Orders.OrderByDescending(order => order.CreatedAt).Take(6)
    });
});

app.MapGet("/api/admin/users", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null ? ForbiddenOrUnauthorized(context, store) : Results.Ok(store.Users.OrderByDescending(user => user.CreatedAt));
});

app.MapPatch("/api/admin/users/{id}/role", (string id, HttpContext context, JsonElement body, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var user = store.Users.FirstOrDefault(item => item.Id == id);
    if (user is null) return NotFound("User not found.");

    user.Role = body.GetStringValue("role") ?? user.Role;
    store.AddActivity("updated", "user", user.Id, $"Updated {user.Email} role to {user.Role}", admin.Email);
    return Results.Ok(user);
});

app.MapGet("/api/admin/activity", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.Activities.OrderByDescending(activity => activity.CreatedAt).Take(100));
});

app.MapGet("/api/admin/notifications", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    return admin is null
        ? ForbiddenOrUnauthorized(context, store)
        : Results.Ok(store.Notifications.OrderByDescending(notification => notification.CreatedAt).Take(150));
});

app.MapGet("/api/admin/exports/products.csv", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var rows = store.Products
        .OrderByDescending(product => product.UpdatedAt)
        .Take(1000)
        .Select(product => new[]
        {
            product.Sku ?? product.Slug,
            product.Name,
            product.Category?.Name ?? "",
            product.Status,
            product.CountInStock.ToString(),
            product.CostPrice.ToString("0.##"),
            product.Price.ToString("0.##"),
            product.OriginalPrice > 0 ? product.OriginalPrice.ToString("0.##") : ""
        });

    return Csv(context, "modern-store-products.csv", ["SKU", "Name", "Category", "Status", "Stock", "Cost Price", "Selling Price", "Original Price"], rows);
});

app.MapGet("/api/admin/exports/orders.csv", (HttpContext context, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);

    var rows = store.Orders
        .OrderByDescending(order => order.CreatedAt)
        .Take(1000)
        .Select(order => new[]
        {
            order.OrderNumber,
            order.ShippingAddress.FullName,
            order.ShippingAddress.Email,
            order.Status,
            order.IsPaid ? "paid" : "pending",
            order.Items.Sum(item => item.Quantity).ToString(),
            order.DiscountPrice.ToString("0.##"),
            order.ShippingPrice.ToString("0.##"),
            order.TaxPrice.ToString("0.##"),
            order.TotalPrice.ToString("0.##"),
            order.CreatedAt.ToString("O")
        });

    return Csv(context, "modern-store-orders.csv", ["Order", "Customer", "Email", "Status", "Payment", "Items", "Discount", "Shipping", "Tax", "Total", "Created"], rows);
});

app.MapPost("/api/upload", async (HttpContext context, HttpRequest request, StoreState store) =>
{
    var admin = RequireAdmin(context, store);
    if (admin is null) return ForbiddenOrUnauthorized(context, store);
    if (!request.HasFormContentType) return BadRequest("Image file is required.");

    var form = await request.ReadFormAsync();
    var file = form.Files.GetFile("image");
    if (file is null || file.Length == 0) return BadRequest("Image file is required.");
    if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) return BadRequest("Only image uploads are allowed.");

    await using var stream = new MemoryStream();
    await file.CopyToAsync(stream);
    var dataUrl = $"data:{file.ContentType};base64,{Convert.ToBase64String(stream.ToArray())}";
    return Results.Created("/api/upload", new
    {
        url = dataUrl,
        publicId = $"local-{Guid.NewGuid():N}"
    });
});

app.Run();

static User? RequireUser(HttpContext context, StoreState store) => store.GetUserFromRequest(context);

static User? RequireAdmin(HttpContext context, StoreState store)
{
    var user = RequireUser(context, store);
    return user?.Role == "admin" ? user : null;
}

static bool CanAccessOrder(User user, Order order) =>
    user.Role == "admin" || order.UserId == user.Id || order.User?.Email == user.Email;

static IResult Unauthorized() => Results.Json(new { message = "Authentication required." }, statusCode: StatusCodes.Status401Unauthorized);

static IResult Forbidden(string message = "Admin access required.") =>
    Results.Json(new { message }, statusCode: StatusCodes.Status403Forbidden);

static IResult ForbiddenOrUnauthorized(HttpContext context, StoreState store) =>
    RequireUser(context, store) is null ? Unauthorized() : Forbidden();

static IResult BadRequest(string message) =>
    Results.Json(new { message }, statusCode: StatusCodes.Status400BadRequest);

static IResult NotFound(string message) =>
    Results.Json(new { message }, statusCode: StatusCodes.Status404NotFound);

static bool IsValidEmail(string value) =>
    Regex.IsMatch(value, "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", RegexOptions.IgnoreCase);

static bool IsLiveWindow(string? startsAt, string? endsAt, DateTimeOffset now)
{
    if (DateTimeOffset.TryParse(startsAt, out var start) && start > now) return false;
    if (DateTimeOffset.TryParse(endsAt, out var end) && end < now) return false;
    return true;
}

static IResult Csv(HttpContext context, string filename, string[] headers, IEnumerable<string[]> rows)
{
    context.Response.Headers["Content-Disposition"] = $"attachment; filename=\"{filename}\"";
    var csv = string.Join("\n", new[] { headers }.Concat(rows).Select(row => string.Join(",", row.Select(EscapeCsv))));
    return Results.Text(csv, "text/csv; charset=utf-8", Encoding.UTF8);
}

static string EscapeCsv(string? value)
{
    var text = value ?? "";
    return text.Contains('"') || text.Contains(',') || text.Contains('\n')
        ? $"\"{text.Replace("\"", "\"\"")}\""
        : text;
}
