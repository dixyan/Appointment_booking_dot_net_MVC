namespace appointment.Models
{
    public class BookingData
    {
        public DateTime Date { get; set; }
        public List<string> Time { get; set; }
        public int Specialist { get; set; }   
        public int Service { get; set; }      
        public CustomerInfo Customer { get; set; }
        public string TotalPrice { get; set; }
        public string Notes { get; set; }
    }

    public class CustomerInfo
    {
        public string Name { get; set; }
        public string Phone { get; set; }
        public string Email { get; set; }
    }

    public class SlotDto
    {
        public string WorkingHoursStart { get; set; }
        public string WorkingHoursEnd { get; set; }
        public TimeSpan? AppointmentStart { get; set; }
        public TimeSpan? AppointmentEnd { get; set; }
        public int ServiceTime { get; set; }
    }
}