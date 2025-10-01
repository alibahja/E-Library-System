namespace Libcore.Models
{
    public class PurchaseRecord
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int BookId { get; set; }
    public DateTime PurchaseDate { get; set; }
    public float Price { get; set; }
    public required string PaymentMethod { get; set; } 
    public string? TransactionId { get; set; }
    
    public User? User { get; set; }
    public Book? Book { get; set; }
}
}