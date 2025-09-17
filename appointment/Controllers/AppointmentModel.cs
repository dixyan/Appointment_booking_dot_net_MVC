namespace appointment.Models
{
    public class BookingData
    {
        public String? Date { get; set; }
        public List<string> Time { get; set; }
        public int Specialist { get; set; }   
        public int Service { get; set; }      
        public CustomerInfo Customer { get; set; }
        public String? TotalPrice { get; set; }
        public String? Notes { get; set; }
    }

    public class CustomerInfo
    {
        public String? Name { get; set; }
        public String? Phone { get; set; }
        public String? Email { get; set; }
    }

    public class SlotDto
    {
        public string WorkingHoursStart { get; set; }
        public string WorkingHoursEnd { get; set; }
        public TimeSpan? AppointmentStart { get; set; }
        public TimeSpan? AppointmentEnd { get; set; }
    }
}