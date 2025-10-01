using Libcore.Models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Libcore.Data
{
    public class PurchaseRepository : IPurchaseRepository
    {
        private readonly UserContext _context;

        public PurchaseRepository(UserContext context)
        {
            _context = context;
        }

        public async Task<PurchaseRecord?> PurchaseBookAsync(int userId, int bookId, string paymentMethod, string? transactionId = null)
        {
            var book = await _context.Books.FindAsync(bookId);
            if (book == null)
                return null;

            var purchaseRecord = new PurchaseRecord
            {
                UserId = userId,
                BookId = bookId,
                PurchaseDate = DateTime.UtcNow,
                Price = book.Price,  // Handle nullable price
                PaymentMethod = paymentMethod ?? "Unknown",
                TransactionId = transactionId
            };

            // Update book sales count safely
            book.HaveBought = (book.HaveBought ) + 1;

            _context.Purchases.Add(purchaseRecord);
            await _context.SaveChangesAsync();

            return purchaseRecord;
        }

        public async Task<IEnumerable<PurchaseRecord>> GetUserPurchasesAsync(int userId)
        {
            return await _context.Purchases
                .Include(p => p.Book)
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.PurchaseDate)
                .ToListAsync();
        }

        public async Task<PurchaseRecord?> GetPurchaseByIdAsync(int id)
        {
            return await _context.Purchases
                .Include(p => p.Book)
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.Id == id);
        }

        public Task<PurchaseRecord> PurchaseBookAsync(int userId, int bookId, string paymentMethod)
        {
            throw new NotImplementedException();
        }
    }
}