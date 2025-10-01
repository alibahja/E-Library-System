using Libcore.Models;

namespace Libcore.Data
{
    public interface IBorrowRepository
    {
        Task<BorrowRecord?> BorrowBookAsync(int userId, int bookId);
        Task<bool> ReturnBookAsync(int borrowRecordId);
        Task<IEnumerable<BorrowRecordDto>> GetUserBorrowedBooksAsync(int userId);

        Task<BorrowRecord?> GetBorrowRecordByIdAsync(int id);

        Task<IEnumerable<BorrowRecord>> GetOverdueBorrowsAsync(); 
}
}