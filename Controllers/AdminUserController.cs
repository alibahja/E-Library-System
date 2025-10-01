using Libcore.Data;
using Libcore.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Controllers
{
    [Route("api/admin/users")]
    [ApiController]
    [Authorize(Roles = "admin")]
    public class AdminUsersController : ControllerBase
    {
        private readonly UserContext _context;

        public AdminUsersController(UserContext context)
        {
            _context = context;
        }

        // GET: api/admin/users
        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetAllUsers()
        {
            var users = await _context.Users
                .Select(u => new
                {
                    u.Id,
                    u.Email,
                    u.Role,
                    u.CreatedAt,
                    // Safe null handling for navigation properties
                    TotalBorrows = u.BorrowedBooks != null ? u.BorrowedBooks.Count : 0,
                    TotalPurchases = u.PurchasedBooks != null ? u.PurchasedBooks.Count : 0
                })
                .ToListAsync();

            return Ok(users);
        }

        // PUT: api/admin/users/{id}/role
        [HttpPut("{id}/role")]
        public async Task<ActionResult> UpdateUserRole(int id, [FromBody] string newRole)
        {
            if (string.IsNullOrEmpty(newRole) || (newRole != "user" && newRole != "admin"))
                return BadRequest("Invalid role. Must be 'user' or 'admin'");

            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound();

            user.Role = newRole;
            await _context.SaveChangesAsync();

            return Ok(new { message = $"User role updated to {newRole}" });
        }

        // GET: api/admin/users/{id}/activity
        [HttpGet("{id}/activity")]
        public async Task<ActionResult> GetUserActivity(int id)
        {
            var user = await _context.Users
                .Include(u => u.BorrowedBooks!)
                    .ThenInclude(b => b.Book)
                .Include(u => u.PurchasedBooks!)
                    .ThenInclude(p => p.Book)
                .FirstOrDefaultAsync(u => u.Id == id);

            if (user == null) return NotFound();

            var activity = new
            {
                User = new { user.Id, user.Email, user.Role },
                BorrowHistory = user.BorrowedBooks != null ? user.BorrowedBooks.Select(b => new
                {
                    b.Id,
                    BookTitle = b.Book != null ? b.Book.Title : "Unknown Book",
                    b.BorrowDate,
                    b.DueDate,
                    b.ReturnDate,
                    b.Status,
                    IsOverdue = b.Status == "Active" && b.DueDate < DateTime.UtcNow
                }) : Enumerable.Empty<object>(),
                PurchaseHistory = user.PurchasedBooks != null ? user.PurchasedBooks.Select(p => new
                {
                    p.Id,
                    BookTitle = p.Book != null ? p.Book.Title : "Unknown Book",
                    p.PurchaseDate,
                    p.Price,
                    p.PaymentMethod
                }) : Enumerable.Empty<object>()
            };

            return Ok(activity);
        }

        // DELETE: api/admin/users/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteUser(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound();

            // Check if user has any active borrows
            var activeBorrows = await _context.Borrows
                .AnyAsync(b => b.UserId == id && b.Status == "Active");
            
            if (activeBorrows)
            {
                return BadRequest(new { message = "Cannot delete user with active book borrows" });
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return Ok(new { message = "User deleted successfully" });
        }

        // GET: api/admin/users/stats
        [HttpGet("stats")]
        public async Task<ActionResult> GetUsersStats()
        {
            var stats = await _context.Users
                .GroupBy(u => 1)
                .Select(g => new
                {
                    TotalUsers = g.Count(),
                    AdminUsers = g.Count(u => u.Role == "admin"),
                    RegularUsers = g.Count(u => u.Role == "user"),
                    NewUsersToday = g.Count(u => u.CreatedAt.Date == DateTime.UtcNow.Date),
                    NewUsersThisWeek = g.Count(u => u.CreatedAt >= DateTime.UtcNow.AddDays(-7))
                })
                .FirstOrDefaultAsync();

            return Ok(stats);
        }
    }
}