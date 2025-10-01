using Libcore.Models;

namespace Libcore.Data
{
    public interface IWishlistRepository
{
    Task<bool> AddToWishlistAsync(int userId, int bookId);
    Task<bool> RemoveFromWishlistAsync(int userId, int bookId);
    Task<IEnumerable<Book>> GetUserWishlistAsync(int userId);
    Task<bool> IsInWishlistAsync(int userId, int bookId);
}
}