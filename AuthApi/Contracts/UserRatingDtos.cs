namespace MyWebApi.Contracts
{
    public class SaveUserRatingDto
    {
        public int ToUserId { get; set; }
        public int Score { get; set; }
    }

    public class AvgUserRatingDto
    {
        public double Average { get; set; }
        public int Count { get; set; }
    }

    public class UserRatingDto
    {
        public int Score { get; set; }
    }
}
