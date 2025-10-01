using Libcore.Models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Libcore.Data
{
    public class WishlistRepository : IWishlistRepository
    {
        private readonly UserContext _context;

        public WishlistRepository(UserContext context)
        {
            _context = context;
        }

        public async Task<bool> AddToWishlistAsync(int userId, int bookId)
        {
            // Check if already in wishlist
            var existingItem = await _context.Items
                .FirstOrDefaultAsync(w => w.UserId == userId && w.BookId == bookId);

            if (existingItem != null)
                return false;

            var wishlistItem = new WishlistItem
            {
                UserId = userId,
                BookId = bookId,
                AddedDate = DateTime.UtcNow
            };

            _context.Items.Add(wishlistItem);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> RemoveFromWishlistAsync(int userId, int bookId)
        {
            var wishlistItem = await _context.Items
                .FirstOrDefaultAsync(w => w.UserId == userId && w.BookId == bookId);

            if (wishlistItem == null)
                return false;

            _context.Items.Remove(wishlistItem);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<Book>> GetUserWishlistAsync(int userId)
        {
            return await _context.Items
                .Where(w => w.UserId == userId)
                .Include(w => w.Book)
                .Select(w => w.Book!)
                .Where(b => b != null) // Filter out null books
                .ToListAsync();
        }

        public async Task<bool> IsInWishlistAsync(int userId, int bookId)
        {
            return await _context.Items
                .AnyAsync(w => w.UserId == userId && w.BookId == bookId);
        }

      

       
    }
}