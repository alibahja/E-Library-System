using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Libcore.Data;
using Libcore.Models;

namespace Libcore.Controllers
{
    [ApiController]
    [Route("api/purchase")]
    [Authorize]
    public class PurchaseController : ControllerBase
    {
        private readonly IPurchaseRepository _purchaseRepository;
        private readonly IBookRepo _bookRepository;

        public PurchaseController(IPurchaseRepository purchaseRepository, IBookRepo bookRepository)
        {
            _purchaseRepository = purchaseRepository;
            _bookRepository = bookRepository;
        }

        // DTO for payment information
        public class PaymentInfo
        {
            public string PaymentMethod { get; set; } = string.Empty;
            public string? CardNumber { get; set; }
            public string? ExpiryDate { get; set; }
            public string? CVV { get; set; }
            public string? PayPalEmail { get; set; }
            public string? TransactionId { get; set; }
        }

        // DTO for purchase response
        public class PurchaseResponse
        {
            public bool Success { get; set; }
            public string Message { get; set; } = string.Empty;
            public PurchaseRecordDto? PurchaseRecord { get; set; }
        }

        // DTO for purchase record
        public class PurchaseRecordDto
        {
            public int Id { get; set; }
            public int BookId { get; set; }
            public string BookTitle { get; set; } = string.Empty;
            public float Price { get; set; }
            public string PaymentMethod { get; set; } = string.Empty;
            public DateTime PurchaseDate { get; set; }
            public string? TransactionId { get; set; }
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

        private bool ValidatePaymentInfo(PaymentInfo paymentInfo)
        {
            if (string.IsNullOrEmpty(paymentInfo.PaymentMethod))
                return false;

            return paymentInfo.PaymentMethod.ToLower() switch
            {
                "credit card" => !string.IsNullOrEmpty(paymentInfo.CardNumber) &&
                                !string.IsNullOrEmpty(paymentInfo.ExpiryDate) &&
                                !string.IsNullOrEmpty(paymentInfo.CVV),
                "paypal" => !string.IsNullOrEmpty(paymentInfo.PayPalEmail),
                "stripe" => true, // Stripe handles validation separately
                "cash" => true,   // Cash payment doesn't need card details
                _ => false
            };
        }

        // POST: api/purchase/{bookId}
        [HttpPost("{bookId}")]
        public async Task<ActionResult<PurchaseResponse>> PurchaseBook(int bookId, [FromBody] PaymentInfo paymentInfo)
        {
            try
            {
                var userId = GetUserIdFromToken();

                // Validate payment information
                if (!ValidatePaymentInfo(paymentInfo))
                {
                    return BadRequest(new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = "Invalid payment information" 
                    });
                }

                // Check if book exists
                var book = await _bookRepository.GetByIdAsync(bookId);
                if (book == null)
                {
                    return NotFound(new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = "Book not found" 
                    });
                }

                // Check if book has a price
                if (book.Price <= 0)
                {
                    return BadRequest(new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = "This book is not available for purchase" 
                    });
                }

                // Check if user already purchased this book
                var existingPurchases = await _purchaseRepository.GetUserPurchasesAsync(userId);
                if (existingPurchases.Any(p => p.BookId == bookId))
                {
                    return BadRequest(new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = "You already own this book" 
                    });
                }

                // Process payment (simulated - integrate with real payment gateway)
                var paymentResult = await ProcessPayment(paymentInfo, (decimal)book.Price);
                if (!paymentResult.Success)
                {
                    return BadRequest(new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = $"Payment failed: {paymentResult.Message}" 
                    });
                }

                // Create purchase record
                var purchaseRecord = await _purchaseRepository.PurchaseBookAsync(
                    userId, 
                    bookId, 
                    paymentInfo.PaymentMethod, 
                    paymentResult.TransactionId);

                if (purchaseRecord == null)
                {
                    return StatusCode(500, new PurchaseResponse 
                    { 
                        Success = false, 
                        Message = "Failed to complete purchase" 
                    });
                }

                // Return success response
                return Ok(new PurchaseResponse 
                { 
                    Success = true,
                    Message = "Purchase completed successfully",
                    PurchaseRecord = new PurchaseRecordDto
                    {
                        Id = purchaseRecord.Id,
                        BookId = purchaseRecord.BookId,
                        BookTitle = book.Title,
                        Price = purchaseRecord.Price,
                        PaymentMethod = purchaseRecord.PaymentMethod,
                        PurchaseDate = purchaseRecord.PurchaseDate,
                        TransactionId = purchaseRecord.TransactionId
                    }
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new PurchaseResponse 
                { 
                    Success = false, 
                    Message = ex.Message 
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new PurchaseResponse 
                { 
                    Success = false, 
                    Message = "An error occurred during purchase",
                    PurchaseRecord = null
                });
            }
        }

        // GET: api/purchase/my-purchases
        [HttpGet("my-purchases")]
        public async Task<ActionResult<List<PurchaseRecordDto>>> GetMyPurchases()
        {
            try
            {
                var userId = GetUserIdFromToken();

                var purchases = await _purchaseRepository.GetUserPurchasesAsync(userId);

                var result = purchases.Select(p => new PurchaseRecordDto
                {
                    Id = p.Id,
                    BookId = p.BookId,
                    BookTitle = p.Book?.Title ?? "Unknown Book",
                    Price = p.Price,
                    PaymentMethod = p.PaymentMethod ,
                    PurchaseDate = p.PurchaseDate,
                    TransactionId = p.TransactionId
                }).ToList();

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while fetching purchases", error = ex.Message });
            }
        }

        // GET: api/purchase/{purchaseId}
        [HttpGet("{purchaseId}")]
        public async Task<ActionResult<PurchaseRecordDto>> GetPurchaseDetails(int purchaseId)
        {
            try
            {
                var userId = GetUserIdFromToken();

                var purchase = await _purchaseRepository.GetPurchaseByIdAsync(purchaseId);
                if (purchase == null)
                {
                    return NotFound(new { message = "Purchase not found" });
                }

                // Users can only see their own purchases
                if (purchase.UserId != userId)
                {
                    return Forbid();
                }

                var result = new PurchaseRecordDto
                {
                    Id = purchase.Id,
                    BookId = purchase.BookId,
                    BookTitle = purchase.Book?.Title ?? "Unknown Book",
                    Price = purchase.Price,
                    PaymentMethod = purchase.PaymentMethod,
                    PurchaseDate = purchase.PurchaseDate,
                    TransactionId = purchase.TransactionId
                };

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while fetching purchase details", error = ex.Message });
            }
        }

        // POST: api/purchase/validate-payment
        [HttpPost("validate-payment")]
        public ActionResult<PaymentValidationResponse> ValidatePayment([FromBody] PaymentInfo paymentInfo)
        {
            try
            {
                var isValid = ValidatePaymentInfo(paymentInfo);
                
                return Ok(new PaymentValidationResponse 
                { 
                    Valid = isValid,
                    Message = isValid ? "Payment information is valid" : "Invalid payment information"
                });
            }
            catch (Exception )
            {
                return StatusCode(500, new PaymentValidationResponse 
                { 
                    Valid = false,
                    Message = "Error validating payment information"
                });
            }
        }

        // Simulated payment processing
        private async Task<PaymentResult> ProcessPayment(PaymentInfo paymentInfo, decimal amount)
        {
            // Simulate API call delay
            await Task.Delay(1000);

            // Simulate payment processing logic
            // In a real application, integrate with payment gateways like:
            // - Stripe
            // - PayPal
            // - Square
            // - Your bank's API

            var random = new Random();
            var success = random.Next(100) > 10; // 90% success rate for simulation

            return new PaymentResult
            {
                Success = success,
                Message = success ? "Payment processed successfully" : "Payment declined",
                TransactionId = success ? $"TXN_{DateTime.UtcNow.Ticks}" : null
            };
        }

        // Helper classes for payment processing
        private class PaymentResult
        {
            public bool Success { get; set; }
            public string Message { get; set; } = string.Empty;
            public string? TransactionId { get; set; }
        }

        public class PaymentValidationResponse
        {
            public bool Valid { get; set; }
            public string Message { get; set; } = string.Empty;
        }
    }
}