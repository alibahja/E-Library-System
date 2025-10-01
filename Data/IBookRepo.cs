using Libcore.Models;
using System.Collections.Generic;

namespace Libcore.Data
{
    public interface IBookRepo
    {
        // Core repository methods
        Task<Book?> GetByIdAsync(int id);
        Task<IEnumerable<Book>> GetAllAsync();
        
        // Unique identifier lookups
        Task<Book?> GetByISBNAsync(string ISBN);
        
        // Collection lookups (return multiple books)
        Task<IEnumerable<Book>> GetByTitleAsync(string title);
        Task<IEnumerable<Book>> GetByAuthorAsync(string author);
        Task<IEnumerable<Book>> GetByGenreAsync(string genre);
        Task<IEnumerable<Book>> GetByTypeAsync(string type);
        Task<IEnumerable<Book>> SearchAsync(string searchTerm);
        Task<object?> GetBookDetailsByIdAsync(int id);
        
        // Admin operations (CRUD)
        Task<Book> AddAsync(Book book);
        Task<Book> UpdateAsync(Book book);
        Task<bool> DeleteAsync(int id);
    }
}