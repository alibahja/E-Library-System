using Libcore.Models;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Data
{
    public class SqlUserRepo : IUserRepo
    {
        private readonly UserContext _context; // Changed from UserContext to AppDbContext

        public SqlUserRepo(UserContext context) // Changed parameter type
        {
            _context = context;
        }

        public async Task<User?> GetByEmail(string email)
        {
            return await _context.Users
                .FirstOrDefaultAsync(u => u.Email == email);
        }

        public async Task<User?> GetById(int id)
        {
            return await _context.Users
                .FindAsync(id);
        }

        public async Task<User> Register(User user)
        {
            // Add the user to the context
            _context.Users.Add(user);
            
            // Save changes to the database
            await _context.SaveChangesAsync();
            
            // Return the registered user (now with ID populated)
            return user;
        }
    }
}