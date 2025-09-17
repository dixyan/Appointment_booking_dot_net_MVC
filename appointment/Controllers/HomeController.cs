using appointment.Models;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Data.SqlClient;
using System.Data;
using System.Diagnostics;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace appointment.Controllers
{
    public class HomeController : Controller
    {
        private IDbConnection _context;

        public HomeController(IDbConnection context)
        {
            _context = context;
        }

        public IActionResult GetAvailableSlots(DateOnly date, int specialistId)
        {
            try
            {
                var bookedSlots = _context.Query<SlotDto>("GetAvailableSlots_sp", new { Date = date.ToDateTime(TimeOnly.MinValue), SpecialistId = specialistId }, commandType: CommandType.StoredProcedure).ToList();

                return Json(new
                {
                    workingHoursStart = bookedSlots.FirstOrDefault()?.WorkingHoursStart,
                    workingHoursEnd = bookedSlots.FirstOrDefault()?.WorkingHoursEnd,
                    appointments = bookedSlots.Select(b => new { b.AppointmentStart, b.AppointmentEnd }).ToList()
                });
            }
            catch (Exception ex)
            {
                return Json(new { error = ex.Message });
            }
        }
        [HttpPost]
        public IActionResult BookAppointment([FromBody] BookingData bookingData)
        {
            if (bookingData == null)
                return Json(new { success = false, error = "Invalid booking data." });

            try
            {
                var table = new DataTable();
                table.Columns.Add("StartTime", typeof(TimeSpan));
                foreach (var t in bookingData.Time)
                {
                    table.Rows.Add(TimeSpan.Parse(t));
                }

                DynamicParameters parameters = new();
                parameters.Add("@CustomerName", bookingData.Customer.Name, DbType.String);
                parameters.Add("@CustomerPhone", bookingData.Customer.Phone, DbType.String);
                parameters.Add("@CustomerEmail", bookingData.Customer.Email, DbType.String);
                parameters.Add("@SpecialistId", bookingData.Specialist, DbType.Int32);
                parameters.Add("@ServiceId", bookingData.Service, DbType.Int32);
                parameters.Add("@AppointmentDate", DateTime.Parse(bookingData.Date), DbType.Date);
                parameters.Add("@StartTime", table.AsTableValuedParameter("TimeList"));
                parameters.Add("@TotalPrice", decimal.Parse(bookingData.TotalPrice.Replace("$", "")), DbType.Decimal);
                parameters.Add("@Status", "booked", DbType.String);
                parameters.Add("@Notes", bookingData.Notes, DbType.String);

                _context.Execute("BookingAppointment_sp", parameters, commandType: CommandType.StoredProcedure);

                return Json(new { success = true, message = "Appointment booked successfully" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, error = ex.Message });
            }
        }

        public IActionResult Index()
        {
            return View();
        }

        public IActionResult GetSpecialist(int serviceId)
        {
            var specialist = _context.Query("GetSpecialist_sp", new { ServiceId = serviceId }, commandType: CommandType.StoredProcedure).ToList();
            return Json(specialist);
        }

        public IActionResult GetService()
        {
            var service = _context.Query("GetService_sp", commandType: CommandType.StoredProcedure).ToList();
            return Json(service);
        }
        public IActionResult Form()
        {
            return View();
        }

        public IActionResult GetAppointmentData()
        {
            var Data = _context.Query("GetAppointmentData_sp", commandType: CommandType.StoredProcedure).ToList();
            return Json(Data);
        }
        public IActionResult Privacy()
        {
            return View();
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
