using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyWebApi.Contracts;
using MyWebApi.Data;
using MyWebApi.Models;

namespace MyWebApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UserRatingController : ControllerBase
    {
        private readonly AppDbContext _db;
        public UserRatingController(AppDbContext db) { _db = db; }

        private int CurrentUserId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(idStr)) throw new Exception("JWT ไม่มี ClaimTypes.NameIdentifier");
            return int.Parse(idStr);
        }

        [HttpPost]
        public async Task<IActionResult> Save([FromBody] SaveUserRatingDto dto)
        {
            var fromUserId = CurrentUserId();

            if (fromUserId == dto.ToUserId)
                return BadRequest("ห้ามโหวตตัวเอง");

            var existing = await _db.UserRatings
                .FirstOrDefaultAsync(r => r.FromUserId == fromUserId && r.ToUserId == dto.ToUserId);

            if (existing == null)
            {
                _db.UserRatings.Add(new UserRating
                {
                    FromUserId = fromUserId,
                    ToUserId = dto.ToUserId,
                    Score = dto.Score
                });
            }
            else
            {
                existing.Score = dto.Score;
            }

            await _db.SaveChangesAsync();
            return Ok(new { success = true, score = dto.Score });
        }

        [AllowAnonymous]
        [HttpGet("avg/{toUserId:int}")]
        public async Task<ActionResult<AvgUserRatingDto>> GetAverage(int toUserId)
        {
            var ratings = await _db.UserRatings
                .Where(r => r.ToUserId == toUserId)
                .ToListAsync();

            if (!ratings.Any())
                return new AvgUserRatingDto { Average = 0, Count = 0 };

            return new AvgUserRatingDto
            {
                Average = ratings.Average(r => r.Score),
                Count = ratings.Count
            };
        }

        [HttpGet("me/{toUserId:int}")]
        public async Task<ActionResult<UserRatingDto>> GetMine(int toUserId)
        {
            var fromUserId = CurrentUserId();

            var rating = await _db.UserRatings
                .FirstOrDefaultAsync(r => r.FromUserId == fromUserId && r.ToUserId == toUserId);

            return new UserRatingDto { Score = rating?.Score ?? 0 };
        }
    }
}
