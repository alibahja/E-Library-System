using Libcore.Models;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Data
{
    public class UserContext : DbContext
    {
        public UserContext(DbContextOptions<UserContext> opt) : base(opt)
        {

        }
        public DbSet<User> Users { get; set; }
        public DbSet<Book> Books { get; set; }

        public DbSet<BorrowRecord> Borrows { get; set; }

        public DbSet<PurchaseRecord> Purchases { get; set; }
        
        public DbSet<WishlistItem> Items { get; set; }
    }
}