using System.ComponentModel.DataAnnotations;

namespace Libcore.Models
{
    public class Book
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(250)]
        public required string Title { get; set; }

        [Required]
        [MaxLength(100)]
        public required string Author { get; set; } // ← PascalCase

        [Required]
        [MaxLength(50)]
        public required string Genre { get; set; }

        [Required]
        [MaxLength(50)]
        public required string Type { get; set; } // ← lowercase 'string'

        [Required]
        public required string ISBN { get; set; }

        public string? CoverUrl { get; set; } // ← Not required if nullable

        public int Rating { get; set; } // ← Not required (default value 0)

        public required string Description { get; set; }

        public DateTime PublicDate { get; set; } // ← Use DateTime, not string

        [Required]
        [MaxLength(50)]
        public required string Language { get; set; }

        public int Pages { get; set; } // ← Not required

        [MaxLength(100)]
        public string? PlaceOfPublishing { get; set; } // ← Not required

        public int HaveBorrowed { get; set; } = 0; // ← Default value
        public int HaveBought { get; set; } = 0; // ← Default value, fixed spelling
        public int CountLeft { get; set; } = 0; // ← Default value

        public float Price { get; set; } // ← Not required
        
         public bool CanBeBorrowed() => CountLeft > 0;
         public bool CanBePurchased() => Price > 0;
    
          public void BorrowBook()
        {
        if (CountLeft > 0)
        {
            CountLeft--;
            HaveBorrowed++;
        }
       }
    
      public void ReturnBook()
      {
        CountLeft++;
      }
    
      public void PurchaseBook()
     {
        HaveBought++;
     }
     }
}