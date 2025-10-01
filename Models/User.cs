using System.ComponentModel.DataAnnotations;

namespace Libcore.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [EmailAddress]
        [MaxLength(256)]
        public required string Email { get; set; }
        [Required]
        [MaxLength(256)]
        public required string passwordHash { get; set; }
       public string Role { get; set; } = "user";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
    public ICollection<BorrowRecord>? BorrowedBooks { get; set; } 
    public ICollection<PurchaseRecord>? PurchasedBooks { get; set; }
    public ICollection<WishlistItem>? Wishlist { get; set; }
    }
}