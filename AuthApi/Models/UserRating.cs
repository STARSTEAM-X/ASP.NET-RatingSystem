namespace MyWebApi.Models
{
    public class UserRating
    {
        public int Id { get; set; }
        public int FromUserId { get; set; }   // คนที่กดโหวต
        public int ToUserId { get; set; }     // คนที่ถูกโหวต
        public int Score { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
