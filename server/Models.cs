using System.Text.Json.Serialization;

namespace ModernStore.Api;

public sealed class ImageAsset
{
    public string Url { get; set; } = "";
    public string Alt { get; set; } = "";
    public string? PublicId { get; set; }
}

public sealed class Variant
{
    public string? Sku { get; set; }
    public string? Color { get; set; }
    public string? Size { get; set; }
    public decimal CostPrice { get; set; }
    public decimal? Price { get; set; }
    public int CountInStock { get; set; }
}

public sealed class Category
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public string Department { get; set; } = "Clothing";
    public string DepartmentSlug { get; set; } = "clothing";
    public string Image { get; set; } = "";
    public bool IsFeatured { get; set; }
}

public sealed class Product
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public string Brand { get; set; } = "Modern Store";
    public string? Sku { get; set; }
    public Category? Category { get; set; }
    public decimal CostPrice { get; set; }
    public decimal Price { get; set; }
    public decimal OriginalPrice { get; set; }
    public List<ImageAsset> Images { get; set; } = [];
    public List<Variant> Variants { get; set; } = [];
    public int CountInStock { get; set; }
    public decimal Rating { get; set; }
    public int NumReviews { get; set; }
    public List<string> Tags { get; set; } = [];
    public List<string> Colors { get; set; } = [];
    public List<string> Sizes { get; set; } = [];
    public bool Featured { get; set; }
    public string Status { get; set; } = "active";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class User
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "user";
    public string? Avatar { get; set; }
    public List<Product> Wishlist { get; set; } = [];
    public List<object> Addresses { get; set; } = [];
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    [JsonIgnore]
    public string Password { get; set; } = "";
}

public sealed class UserSummary
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
}

public sealed class Review
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("product")]
    public string ProductId { get; set; } = "";
    public UserSummary? User { get; set; }
    public decimal Rating { get; set; } = 5;
    public string Comment { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ShippingAddress
{
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Street { get; set; } = "";
    public string City { get; set; } = "";
    public string PostalCode { get; set; } = "";
    public string Country { get; set; } = "";
}

public sealed class OrderItem
{
    [JsonPropertyName("product")]
    public string ProductId { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Image { get; set; }
    public decimal CostPrice { get; set; }
    public decimal Price { get; set; }
    public int Quantity { get; set; }
    public string? Size { get; set; }
    public string? Color { get; set; }
}

public sealed class StatusHistoryItem
{
    public string Status { get; set; } = "pending";
    public string Note { get; set; } = "";
    public DateTimeOffset ChangedAt { get; set; } = DateTimeOffset.UtcNow;
    public string? ChangedBy { get; set; }
}

public sealed class Order
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string OrderNumber { get; set; } = "";
    public string InvoiceNumber { get; set; } = "";
    public string UserId { get; set; } = "";

    [JsonPropertyName("user")]
    public UserSummary? User { get; set; }
    public List<OrderItem> Items { get; set; } = [];
    public ShippingAddress ShippingAddress { get; set; } = new();
    public string PaymentMethod { get; set; } = "Cash on Delivery";
    public string? CouponCode { get; set; }
    public string? CouponName { get; set; }
    public string Status { get; set; } = "pending";
    public string ReturnStatus { get; set; } = "none";
    public bool IsPaid { get; set; }
    public DateTimeOffset? PaidAt { get; set; }
    public DateTimeOffset? DeliveredAt { get; set; }
    public Dictionary<string, object?>? PaymentResult { get; set; }
    public decimal ItemsPrice { get; set; }
    public decimal DiscountPrice { get; set; }
    public decimal ShippingPrice { get; set; }
    public decimal TaxPrice { get; set; }
    public decimal TotalPrice { get; set; }
    public List<StatusHistoryItem> StatusHistory { get; set; } = [];
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Coupon
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Type { get; set; } = "percent";
    public decimal Value { get; set; }
    public decimal MinSubtotal { get; set; }
    public decimal MaxDiscount { get; set; }
    public bool IsActive { get; set; } = true;
    public int UsedCount { get; set; }
    public int UsageLimit { get; set; }
    public string? StartsAt { get; set; }
    public string? EndsAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ShippingSetting
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "shipping-standard";
    public string Name { get; set; } = "Standard shipping";
    public decimal BaseRate { get; set; } = 12;
    public decimal FreeShippingThreshold { get; set; } = 150;
    public decimal TaxRate { get; set; } = 0.08m;
    public string EstimatedDays { get; set; } = "3-5 business days";
    public bool IsDefault { get; set; } = true;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class SaleBanner
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string EventType { get; set; } = "";
    public string Title { get; set; } = "";
    public string Subtitle { get; set; } = "";
    public string DiscountText { get; set; } = "";
    public string PromoCode { get; set; } = "";
    public string CtaLabel { get; set; } = "Shop Sale";
    public string CtaLink { get; set; } = "/shop";
    public string Image { get; set; } = "";
    public string? StartsAt { get; set; }
    public string? EndsAt { get; set; }
    public bool IsActive { get; set; }
    public int Priority { get; set; } = 1;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ReturnRequest
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("order")]
    public string OrderId { get; set; } = "";
    public string OrderNumber { get; set; } = "";

    [JsonPropertyName("customer")]
    public string CustomerId { get; set; } = "";
    public string CustomerName { get; set; } = "";
    public string CustomerEmail { get; set; } = "";
    public List<OrderItem> Items { get; set; } = [];
    public string Reason { get; set; } = "";
    public decimal RefundAmount { get; set; }
    public string Status { get; set; } = "requested";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class NotificationLog
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Type { get; set; } = "";
    public string Recipient { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Message { get; set; } = "";
    public string Status { get; set; } = "queued";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class AdminActivity
{
    [JsonPropertyName("_id")]
    public string Id { get; set; } = "";
    public string Action { get; set; } = "updated";
    public string Entity { get; set; } = "store";
    public string EntityId { get; set; } = "";
    public string Summary { get; set; } = "";
    public string AdminEmail { get; set; } = "admin@modernstore.dev";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
