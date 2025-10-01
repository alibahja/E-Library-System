namespace Libcore.Models
{
    
    public class BorrowRecord
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int BookId { get; set; }
    public DateTime BorrowDate { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public string? Status { get; set; } // "Active", "Returned", "Overdue"
    
    public User? User { get; set; }
    public Book? Book { get; set; }
}
}