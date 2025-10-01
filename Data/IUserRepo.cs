using Libcore.Models;

namespace Libcore.Data{
    
    public interface IUserRepo
    {
        Task<User> Register(User user);

        Task<User?> GetByEmail(string email);

        Task<User?> GetById(int id);
    }
}