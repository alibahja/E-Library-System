using Libcore.Models;

namespace Libcore.Data
{
    public interface IPurchaseRepository
    {
        Task<PurchaseRecord?> PurchaseBookAsync(int userId, int bookId, string paymentMethod, string? transactionId=null);
        Task<IEnumerable<PurchaseRecord>> GetUserPurchasesAsync(int userId);

        Task<PurchaseRecord?> GetPurchaseByIdAsync(int id);
}
}