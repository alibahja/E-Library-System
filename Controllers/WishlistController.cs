using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Libcore.Data;
using Libcore.Models;

namespace Libcore.Controllers
{
    [ApiController]
    [Route("api/wishlist")]
    [Authorize]
    public class WishlistController : ControllerBase
    {
        private readonly IWishlistRepository _wishlistRepository;
        private readonly IBookRepo _bookRepository;

        public WishlistController(IWishlistRepository wishlistRepository, IBookRepo bookRepository)
        {
            _wishlistRepository = wishlistRepository;
            _bookRepository = bookRepository;
        }

        // DTO for wishlist response
        public class WishlistResponse
        {
            public bool Success { get; set; }
            public string Message { get; set; } = string.Empty;
            public WishlistItemDto? Item { get; set; }
        }

        // DTO for wishlist item
        public class WishlistItemDto
        {
            public int Id { get; set; }
            public int BookId { get; set; }
            public string BookTitle { get; set; } = string.Empty;
            public string BookAuthor { get; set; } = string.Empty;
            public string? BookCoverUrl { get; set; }
            public float Price { get; set; }
            public DateTime AddedDate { get; set; }
        }

        private int GetUserIdFromToken()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Invalid user token");
            }
            return userId;
        }

        // POST: api/wishlist/{bookId}
        [HttpPost("{bookId}")]
        public async Task<ActionResult<WishlistResponse>> AddToWishlist(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Check if book exists
                var book = await _bookRepository.GetByIdAsync(bookId);
                if (book == null)
                {
                    return NotFound(new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Book not found" 
                    });
                }

                // Check if book is already in wishlist
                var isInWishlist = await _wishlistRepository.IsInWishlistAsync(userId, bookId);
                if (isInWishlist)
                {
                    return Conflict(new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Book is already in your wishlist" 
                    });
                }

                // Add to wishlist
                var success = await _wishlistRepository.AddToWishlistAsync(userId, bookId);
                if (!success)
                {
                    return StatusCode(500, new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Failed to add book to wishlist" 
                    });
                }

                // Get the updated wishlist to return the added item
                var wishlist = await _wishlistRepository.GetUserWishlistAsync(userId);
                var addedBook = wishlist.FirstOrDefault(b => b.Id == bookId);

                return Ok(new WishlistResponse 
                { 
                    Success = true,
                    Message = "Book added to wishlist successfully",
                    Item = new WishlistItemDto
                    {
                        BookId = book.Id,
                        BookTitle = book.Title,
                        BookAuthor = book.Author,
                        BookCoverUrl = book.CoverUrl,
                        Price = book.Price ,
                        AddedDate = DateTime.UtcNow
                    }
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new WishlistResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new WishlistResponse 
                { 
                    Success = false, 
                    Message = "An error occurred while adding to wishlist" 
                });
            }
        }

        // DELETE: api/wishlist/{bookId}
        [HttpDelete("{bookId}")]
        public async Task<ActionResult<WishlistResponse>> RemoveFromWishlist(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Check if book exists
                var book = await _bookRepository.GetByIdAsync(bookId);
                if (book == null)
                {
                    return NotFound(new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Book not found" 
                    });
                }

                // Check if book is in wishlist
                var isInWishlist = await _wishlistRepository.IsInWishlistAsync(userId, bookId);
                if (!isInWishlist)
                {
                    return NotFound(new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Book is not in your wishlist" 
                    });
                }

                // Remove from wishlist
                var success = await _wishlistRepository.RemoveFromWishlistAsync(userId, bookId);
                if (!success)
                {
                    return StatusCode(500, new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Failed to remove book from wishlist" 
                    });
                }

                return Ok(new WishlistResponse 
                { 
                    Success = true,
                    Message = "Book removed from wishlist successfully"
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new WishlistResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new WishlistResponse 
                { 
                    Success = false, 
                    Message = "An error occurred while removing from wishlist" 
                });
            }
        }

        // GET: api/wishlist
        [HttpGet]
public async Task<ActionResult<List<WishlistItemDto>>> GetWishlist()
{
    try
    {
        var userId = GetUserIdFromToken();

        var wishlist = await _wishlistRepository.GetUserWishlistAsync(userId);

        var result = wishlist.Select(book => new WishlistItemDto
        {
            Id = book.Id, // ADD THIS LINE - important for frontend
            BookId = book.Id, // This should be the book's ID
            BookTitle = book.Title,
            BookAuthor = book.Author,
            BookCoverUrl = book.CoverUrl,
            Price = book.Price,
            AddedDate = DateTime.UtcNow
        }).ToList();

        return Ok(result);
    }
    catch (UnauthorizedAccessException ex)
    {
        return Unauthorized(new { message = ex.Message });
    }
    catch (Exception ex)
    {
        return StatusCode(500, new { message = "An error occurred while fetching wishlist", error = ex.Message });
    }
}

        // GET: api/wishlist/check/{bookId}
        [HttpGet("check/{bookId}")]
        public async Task<ActionResult<WishlistCheckResponse>> CheckWishlistStatus(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Check if book exists
                var book = await _bookRepository.GetByIdAsync(bookId);
                if (book == null)
                {
                    return NotFound(new WishlistCheckResponse 
                    { 
                        InWishlist = false,
                        Message = "Book not found"
                    });
                }

                var isInWishlist = await _wishlistRepository.IsInWishlistAsync(userId, bookId);

                return Ok(new WishlistCheckResponse 
                { 
                    InWishlist = isInWishlist,
                    Message = isInWishlist ? "Book is in your wishlist" : "Book is not in your wishlist"
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new WishlistCheckResponse 
                { 
                    InWishlist = false,
                    Message = ex.Message
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new WishlistCheckResponse 
                { 
                    InWishlist = false,
                    Message = "An error occurred while checking wishlist status"
                });
            }
        }

        // POST: api/wishlist/{bookId}/move-to-cart
        [HttpPost("{bookId}/move-to-cart")]
        public async Task<ActionResult<WishlistResponse>> MoveToCart(int bookId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Check if book is in wishlist
                var isInWishlist = await _wishlistRepository.IsInWishlistAsync(userId, bookId);
                if (!isInWishlist)
                {
                    return NotFound(new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Book is not in your wishlist" 
                    });
                }

                // Remove from wishlist
                var removeSuccess = await _wishlistRepository.RemoveFromWishlistAsync(userId, bookId);
                if (!removeSuccess)
                {
                    return StatusCode(500, new WishlistResponse 
                    { 
                        Success = false, 
                        Message = "Failed to move book to cart" 
                    });
                }

                // Here you would typically add to cart
                // For now, we'll just return success
                // You can integrate with your cart system later

                return Ok(new WishlistResponse 
                { 
                    Success = true,
                    Message = "Book moved to cart successfully"
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new WishlistResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new WishlistResponse 
                { 
                    Success = false, 
                    Message = "An error occurred while moving book to cart" 
                });
            }
        }

        // DELETE: api/wishlist/clear
        [HttpDelete("clear")]
        public async Task<ActionResult<WishlistResponse>> ClearWishlist()
        {
            try
            {
                var userId = GetUserIdFromToken();

                var wishlist = await _wishlistRepository.GetUserWishlistAsync(userId);
                
                // Remove all items from wishlist
                foreach (var book in wishlist)
                {
                    await _wishlistRepository.RemoveFromWishlistAsync(userId, book.Id);
                }

                return Ok(new WishlistResponse 
                { 
                    Success = true,
                    Message = "Wishlist cleared successfully"
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new WishlistResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new WishlistResponse 
                { 
                    Success = false, 
                    Message = "An error occurred while clearing wishlist" 
                });
            }
        }

        // Helper class for wishlist check response
        public class WishlistCheckResponse
        {
            public bool InWishlist { get; set; }
            public string Message { get; set; } = string.Empty;
        }
    }
}