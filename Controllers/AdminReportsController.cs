using Libcore.Data;
using Libcore.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Libcore.Controllers
{
    [Route("api/admin/reports")]
    [ApiController]
    [Authorize(Roles = "admin")]
    public class AdminReportsController : ControllerBase
    {
        private readonly UserContext _context;

        public AdminReportsController(UserContext context)
        {
            _context = context;
        }

        // GET: api/admin/reports/popular-books
        [HttpGet("popular-books")]
        public async Task<ActionResult> GetPopularBooksReport([FromQuery] string? timePeriod = "all")
        {
            try
            {
                var query = _context.Books
                    .Select(b => new
                    {
                        Book = b,
                        TotalBorrows = b.HaveBorrowed,
                        TotalPurchases = b.HaveBought,
                        TotalRevenue = (float)(b.HaveBought * b.Price)
                    });

                // Filter by time period if specified
                if (timePeriod != "all")
                {
                    var startDate = timePeriod switch
                    {
                        "week" => DateTime.UtcNow.AddDays(-7),
                        "month" => DateTime.UtcNow.AddDays(-30),
                        "year" => DateTime.UtcNow.AddDays(-365),
                        _ => DateTime.UtcNow.AddDays(-30) // default to month
                    };

                    // For time-based filtering, we need to join with borrows and purchases
                    query = _context.Books
                        .Select(b => new
                        {
                            Book = b,
                            TotalBorrows = _context.Borrows
                                .Count(br => br.BookId == b.Id && br.BorrowDate >= startDate),
                            TotalPurchases = _context.Purchases
                                .Count(p => p.BookId == b.Id && p.PurchaseDate >= startDate),
                            TotalRevenue = _context.Purchases
                                .Where(p => p.BookId == b.Id && p.PurchaseDate >= startDate)
                                .Sum(p => (float?)p.Price) ?? 0
                        });
                }

                var popularBooks = await query
                    .OrderByDescending(x => x.TotalBorrows + x.TotalPurchases)
                    .Take(20)
                    .ToListAsync();

                return Ok(new
                {
                    TimePeriod = timePeriod,
                    PopularBooks = popularBooks.Select(x => new
                    {
                        x.Book.Id,
                        x.Book.Title,
                        x.Book.Author,
                        x.Book.Genre,
                        TotalBorrows = x.TotalBorrows,
                        TotalPurchases = x.TotalPurchases,
                        TotalRevenue = x.TotalRevenue,
                        TotalEngagement = x.TotalBorrows + x.TotalPurchases
                    })
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating popular books report", error = ex.Message });
            }
        }

        // GET: api/admin/reports/revenue
        [HttpGet("revenue")]
        public async Task<ActionResult> GetRevenueReport(
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
        {
            try
            {
                // Set default date range (last 30 days)
                startDate ??= DateTime.UtcNow.AddDays(-30);
                endDate ??= DateTime.UtcNow;

                var revenueData = await _context.Purchases
                    .Where(p => p.PurchaseDate >= startDate && p.PurchaseDate <= endDate)
                    .GroupBy(p => new { Date = p.PurchaseDate.Date })
                    .Select(g => new
                    {
                        Date = g.Key.Date,
                        DailyRevenue = g.Sum(p => p.Price),
                        TransactionCount = g.Count(),
                        AverageTransaction = g.Average(p => p.Price)
                    })
                    .OrderBy(x => x.Date)
                    .ToListAsync();

                var totalRevenue = revenueData.Sum(x => x.DailyRevenue);
                var totalTransactions = revenueData.Sum(x => x.TransactionCount);

                return Ok(new
                {
                    StartDate = startDate,
                    EndDate = endDate,
                    TotalRevenue = totalRevenue,
                    TotalTransactions = totalTransactions,
                    AverageDailyRevenue = totalRevenue / (endDate.Value - startDate.Value).Days,
                    DailyBreakdown = revenueData
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating revenue report", error = ex.Message });
            }
        }

        // GET: api/admin/reports/user-activity
        [HttpGet("user-activity")]
        public async Task<ActionResult> GetUserActivityReport([FromQuery] string? period = "month")
        {
            try
            {
                var days = period switch
                {
                    "week" => 7,
                    "month" => 30,
                    "quarter" => 90,
                    "year" => 365,
                    _ => 30
                };

                var startDate = DateTime.UtcNow.AddDays(-days);

                var userActivity = await _context.Users
                    .Select(u => new
                    {
                        User = new { u.Id, u.Email, u.Role, u.CreatedAt },
                        RecentBorrows = u.BorrowedBooks != null ? 
                            u.BorrowedBooks.Count(b => b.BorrowDate >= startDate) : 0,
                        RecentPurchases = u.PurchasedBooks != null ? 
                            u.PurchasedBooks.Count(p => p.PurchaseDate >= startDate) : 0,
                        TotalBorrows = u.BorrowedBooks != null ? u.BorrowedBooks.Count : 0,
                        TotalPurchases = u.PurchasedBooks != null ? u.PurchasedBooks.Count : 0,
                        LastActivity = u.BorrowedBooks != null && u.BorrowedBooks.Any() ? 
                            u.BorrowedBooks.Max(b => b.BorrowDate) :
                            (u.PurchasedBooks != null && u.PurchasedBooks.Any() ? 
                                u.PurchasedBooks.Max(p => p.PurchaseDate) : u.CreatedAt)
                    })
                    .OrderByDescending(u => u.RecentBorrows + u.RecentPurchases)
                    .Take(50)
                    .ToListAsync();

                var summary = new
                {
                    TotalActiveUsers = userActivity.Count(u => u.RecentBorrows > 0 || u.RecentPurchases > 0),
                    TotalBorrows = userActivity.Sum(u => u.RecentBorrows),
                    TotalPurchases = userActivity.Sum(u => u.RecentPurchases),
                    AvgBorrowsPerUser = userActivity.Average(u => u.RecentBorrows),
                    AvgPurchasesPerUser = userActivity.Average(u => u.RecentPurchases)
                };

                return Ok(new
                {
                    Period = period,
                    Summary = summary,
                    UserActivity = userActivity
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating user activity report", error = ex.Message });
            }
        }

        // GET: api/admin/reports/genre-analytics
        [HttpGet("genre-analytics")]
        public async Task<ActionResult> GetGenreAnalytics()
        {
            try
            {
                var genreStats = await _context.Books
                    .GroupBy(b => b.Genre)
                    .Select(g => new
                    {
                        Genre = g.Key,
                        BookCount = g.Count(),
                        TotalBorrows = g.Sum(b => b.HaveBorrowed),
                        TotalPurchases = g.Sum(b => b.HaveBought),
                        TotalRevenue = g.Sum(b => b.HaveBought * b.Price),
                        AverageRating = g.Average(b => b.Rating),
                        AvailableBooks = g.Sum(b => b.CountLeft)
                    })
                    .OrderByDescending(g => g.TotalBorrows + g.TotalPurchases)
                    .ToListAsync();

                return Ok(genreStats);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating genre analytics", error = ex.Message });
            }
        }

        // GET: api/admin/reports/overdue-analysis
        // GET: api/admin/reports/overdue-analysis
[HttpGet("overdue-analysis")]
// GET: api/admin/reports/overdue-analysis
public async Task<ActionResult> GetOverdueAnalysis()
{
    try
    {
        // Step 1: Get the raw overdue data
        var overdueBorrows = await _context.Borrows
            .Include(b => b.Book)
            .Include(b => b.User)
            .Where(b => b.Status == "Active" && b.DueDate < DateTime.UtcNow)
            .Select(b => new
            {
                UserId = b.UserId,
                UserEmail = b.User != null ? b.User.Email : "Unknown",
                BookTitle = b.Book != null ? b.Book.Title : "Unknown",
                DueDate = b.DueDate,
                DaysOverdue = (DateTime.UtcNow - b.DueDate).Days
            })
            .ToListAsync();

        // Step 2: Group and process in memory (not in SQL)
        var overdueAnalysis = overdueBorrows
            .GroupBy(b => b.UserId)
            .Select(g => new
            {
                UserId = g.Key,
                UserEmail = g.First().UserEmail,
                OverdueCount = g.Count(),
                TotalOverdueDays = g.Sum(b => b.DaysOverdue),
                AverageOverdueDays = g.Average(b => b.DaysOverdue),
                OverdueBooks = g.Select(b => new
                {
                    BookTitle = b.BookTitle,
                    DueDate = b.DueDate,
                    DaysOverdue = b.DaysOverdue
                })
            })
            .OrderByDescending(x => x.OverdueCount)
            .ToList();

        var summary = new
        {
            TotalOverdueBooks = overdueAnalysis.Sum(x => x.OverdueCount),
            TotalUsersWithOverdue = overdueAnalysis.Count,
            AverageOverdueDays = overdueAnalysis.Count > 0 ? overdueAnalysis.Average(x => x.AverageOverdueDays) : 0
        };

        return Ok(new
        {
            Summary = summary,
            OverdueUsers = overdueAnalysis
        });
    }
    catch (Exception ex)
    {
        return StatusCode(500, new { message = "Error generating overdue analysis", error = ex.Message });
    }
}

        // GET: api/admin/reports/financial-summary
        [HttpGet("financial-summary")]
        public async Task<ActionResult> GetFinancialSummary([FromQuery] int? year = null)
        {
            try
            {
                year ??= DateTime.UtcNow.Year;

                var monthlyRevenue = await _context.Purchases
                    .Where(p => p.PurchaseDate.Year == year)
                    .GroupBy(p => new { p.PurchaseDate.Year, p.PurchaseDate.Month })
                    .Select(g => new
                    {
                        Year = g.Key.Year,
                        Month = g.Key.Month,
                        Revenue = g.Sum(p => p.Price),
                        Transactions = g.Count(),
                        AverageTicket = g.Average(p => p.Price)
                    })
                    .OrderBy(x => x.Year)
                    .ThenBy(x => x.Month)
                    .ToListAsync();

                var paymentMethodStats = await _context.Purchases
                    .Where(p => p.PurchaseDate.Year == year)
                    .GroupBy(p => p.PaymentMethod)
                    .Select(g => new
                    {
                        PaymentMethod = g.Key,
                        Revenue = g.Sum(p => p.Price),
                        Transactions = g.Count(),
                        Percentage = (decimal)g.Count() / _context.Purchases.Count(p => p.PurchaseDate.Year == year) * 100
                    })
                    .ToListAsync();

                var yearlyComparison = await _context.Purchases
                    .GroupBy(p => p.PurchaseDate.Year)
                    .Select(g => new
                    {
                        Year = g.Key,
                        Revenue = g.Sum(p => p.Price),
                        Growth = g.Key > year - 1 ? 
                            (g.Sum(p => p.Price) - _context.Purchases
                                .Where(p => p.PurchaseDate.Year == g.Key - 1)
                                .Sum(p => (float?)p.Price)) / 
                            _context.Purchases
                                .Where(p => p.PurchaseDate.Year == g.Key - 1)
                                .Sum(p => (float?)p.Price) * 100 : (float?)null
                    })
                    .Where(x => x.Year >= year - 2) // Last 3 years including current
                    .OrderBy(x => x.Year)
                    .ToListAsync();

                return Ok(new
                {
                    Year = year,
                    MonthlyRevenue = monthlyRevenue,
                    PaymentMethodStats = paymentMethodStats,
                    YearlyComparison = yearlyComparison,
                    TotalYearRevenue = monthlyRevenue.Sum(x => x.Revenue)
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating financial summary", error = ex.Message });
            }
        }

        // GET: api/admin/reports/system-health
        [HttpGet("system-health")]
        public async Task<ActionResult> GetSystemHealthReport()
        {
            try
            {
                var now = DateTime.UtcNow;

                var healthStats = new
                {
                    Database = new
                    {
                        TotalBooks = await _context.Books.CountAsync(),
                        TotalUsers = await _context.Users.CountAsync(),
                        TotalBorrowRecords = await _context.Borrows.CountAsync(),
                        TotalPurchaseRecords = await _context.Purchases.CountAsync(),
                        DatabaseSize = "N/A" // You can add actual DB size query if supported
                    },
                    Inventory = new
                    {
                        LowStockBooks = await _context.Books.CountAsync(b => b.CountLeft <= 3),
                        OutOfStockBooks = await _context.Books.CountAsync(b => b.CountLeft == 0),
                        TotalAvailableCopies = await _context.Books.SumAsync(b => b.CountLeft)
                    },
                    Activity = new
                    {
                        BorrowsToday = await _context.Borrows.CountAsync(b => b.BorrowDate.Date == now.Date),
                        PurchasesToday = await _context.Purchases.CountAsync(b => b.PurchaseDate.Date == now.Date),
                        ActiveBorrows = await _context.Borrows.CountAsync(b => b.Status == "Active"),
                        OverdueBorrows = await _context.Borrows.CountAsync(b => 
                            b.Status == "Active" && b.DueDate < now)
                    },
                    Performance = new
                    {
                        AvgBooksPerUser = await _context.Users.AverageAsync(u => 
                            (u.BorrowedBooks != null ? u.BorrowedBooks.Count : 0) + 
                            (u.PurchasedBooks != null ? u.PurchasedBooks.Count : 0)),
                        PopularityIndex = await _context.Books.AverageAsync(b => b.HaveBorrowed + b.HaveBought)
                    }
                };

                return Ok(healthStats);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error generating system health report", error = ex.Message });
            }
        }

        // POST: api/admin/reports/export
        [HttpPost("export")]
        public async Task<ActionResult> ExportReport([FromBody] ExportRequest request)
        {
            try
            {
                // This would generate and return a file (CSV, PDF, etc.)
                // For now, return the data that would be exported
                object reportData = request.ReportType.ToLower() switch
                {
                    "popular-books" => await GetPopularBooksData(request),
                    "revenue" => await GetRevenueData(request),
                    "user-activity" => await GetUserActivityData(request),
                    _ => new { Error = "Unsupported report type" }
                };

                return Ok(new
                {
                    ReportType = request.ReportType,
                    Format = request.Format,
                    GeneratedAt = DateTime.UtcNow,
                    Data = reportData
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error exporting report", error = ex.Message });
            }
        }

        private async Task<object> GetPopularBooksData(ExportRequest request)
        {
            var data = await _context.Books
                .OrderByDescending(b => b.HaveBorrowed + b.HaveBought)
                .Take(100)
                .Select(b => new
                {
                    b.Title,
                    b.Author,
                    b.Genre,
                    b.ISBN,
                    BorrowCount = b.HaveBorrowed,
                    PurchaseCount = b.HaveBought,
                    TotalRevenue = b.HaveBought * b.Price
                })
                .ToListAsync();

            return data;
        }

        private async Task<object> GetRevenueData(ExportRequest request)
        {
            var data = await _context.Purchases
                .Include(p => p.Book)
                .Where(p => p.PurchaseDate >= DateTime.UtcNow.AddDays(-30))
                .Select(p => new
                {
                    p.PurchaseDate,
                    BookTitle = p.Book != null ? p.Book.Title : "Unknown",
                    p.Price,
                    p.PaymentMethod,
                    p.TransactionId
                })
                .ToListAsync();

            return data;
        }

        private async Task<object> GetUserActivityData(ExportRequest request)
        {
            var data = await _context.Users
                .Select(u => new
                {
                    u.Email,
                    u.Role,
                    u.CreatedAt,
                    TotalBorrows = u.BorrowedBooks != null ? u.BorrowedBooks.Count : 0,
                    TotalPurchases = u.PurchasedBooks != null ? u.PurchasedBooks.Count : 0,
                    LastActivity = u.BorrowedBooks != null && u.BorrowedBooks.Any() ? 
                        u.BorrowedBooks.Max(b => b.BorrowDate) : u.CreatedAt
                })
                .ToListAsync();

            return data;
        }
    }

    public class ExportRequest
    {
        public string ReportType { get; set; } = string.Empty;
        public string Format { get; set; } = "json";
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? TimePeriod { get; set; }
    }
}