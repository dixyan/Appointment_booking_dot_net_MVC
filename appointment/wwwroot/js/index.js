class AppointmentScheduler {
    constructor() {
        this.selectedDate = null;
        this.selectedTime = [];
        this.selectedSpecialist = null;
        this.selectedService = null;

        this.timeSlots = [
            '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
            '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
            '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
            '18:00', '18:30', '19:00', '19:30', '20:00'
        ];

        this.init();
    }

    init() {
        this.renderCalendar();
        this.bindEvents();
        this.updateBookingStatus();
        this.updateService();
    }

    bindEvents() {
        $('#specialistSelect').on('change', () => {
            this.selectedSpecialist = $('#specialistSelect').val();
            this.updateTotalPrice();
            this.updateBookingStatus();
            this.tryRenderTimeSlots();
        });

        $('#serviceSelect').on('change', () => {
            this.selectedService = $('#serviceSelect').val();
            this.updateTotalPrice();
            this.updateBookingStatus();

            this.updateSpecialist();

        });

        $('#bookingButton').on('click', () => this.completeBooking());

        $('#customerName, #customerPhone, #customerEmail').on('input', () => this.updateBookingStatus());
    }

    renderCalendar() {
        const calendarEl = document.getElementById('calendar');

        this.calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            selectable: true,
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth',
            },
            dateClick: (info) => {

                document.querySelectorAll('.fc-daygrid-day.selected').forEach(day => {
                    day.classList.remove('selected');
                });
                info.dayEl.classList.add('selected');

                this.selectDate(info.dateStr);
            },
            validRange: (nowDate) => {
                return { start: nowDate };
            }
        });

        this.calendar.render();
    }

    selectDate(dateString) {
        this.selectedDate = dateString;
        this.selectedTime = [];

        this.updateBookingDetails();
        this.updateBookingStatus();
        this.tryRenderTimeSlots();
    }

    renderTimeSlots() {
        const $timeSlotsContainer = $('#timeSlots');
        const $selectedDateDisplay = $('#selectedDateDisplay');

        $timeSlotsContainer.empty();

        const date = new Date(this.selectedDate);
        $selectedDateDisplay.text(`Available slots for ${date.toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        })}`);

        const specialistName = $('#specialistSelect option:selected').text();
        $('#selectedSpecialistDisplay').text(specialistName);

        $.ajax({
            url: 'GetAvailableSlots',
            type: 'GET',
            data: { date: this.selectedDate, specialistId: this.selectedSpecialist },
            success: (response) => {
                const workingStart = response.workingHoursStart || "09:00";
                const workingEnd = response.workingHoursEnd || "17:00";
                const appointments = response.appointments || [];

                const parseTime = (timeStr) => {
                    const parts = timeStr.split(':');
                    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
                };

                const workingStartMinutes = parseTime(workingStart);
                const workingEndMinutes = parseTime(workingEnd);

                const isSlotBooked = (slotTime) => {
                    const slotMinutes = parseTime(slotTime);
                    return appointments.some(a => {
                        const start = parseTime(a.appointmentStart);
                        const end = parseTime(a.appointmentEnd);
                        return slotMinutes >= start && slotMinutes < end;
                    });
                };

                $timeSlotsContainer.empty(); 

                this.timeSlots.forEach(time => {
                    const $slot = $('<div>')
                        .addClass('time-slot p-1 border rounded text-center text-sm')
                        .text(time);

                    const slotMinutes = parseTime(time);
                    const withinWorkingHours = slotMinutes >= workingStartMinutes && slotMinutes < workingEndMinutes;

                    if (isSlotBooked(time)) {
                        $slot.addClass('booked bg-yellow-300').text(`${time} (Booked)`);
                    } else if (withinWorkingHours) {
                        $slot.addClass('available cursor-pointer').on('click', () => this.selectTime(time, $slot));
                        if (this.selectedTime === time) {
                            $slot.addClass('selected bg-green-300');
                        }
                    } else {
                        $slot.addClass('unavailable bg-gray-300').text(`${time} (Unavailable)`);
                    }

                    $timeSlotsContainer.append($slot);
                });
            }
        });

    }

    selectTime(time, $element) {
        if ($element.hasClass('selected')) {
            $element.removeClass('selected bg-green-300');
            this.selectedTime = this.selectedTime.filter(t => t !== time);
        }
        else {
            $element.addClass('selected bg-green-300');
            if (!this.selectedTime.includes(time)) {
                this.selectedTime.push(time);
            }
        }

        this.updateBookingDetails();
        this.updateBookingStatus();
    }


    updateSpecialist() {
        const serviceId = this.selectedService;

        $.ajax({
            url: 'GetSpecialist',
            type: 'GET',
            data: { serviceId },
            dataType: 'json',
            success: (response) => {
                const $select = $('#specialistSelect');
                $select.find('option:not(:first)').remove();

                response.forEach(specialist => {
                    const option = $('<option>')
                        .val(specialist.SpecialistId)
                        .text(`${specialist.Name} - ${specialist.Speciality} ($${specialist.Charges})`)
                        .attr('data-price', specialist.Charges);

                    $select.append(option);
                });

                this.selectedSpecialist = $select.val();
                this.updateTotalPrice();
                this.updateBookingStatus();
                this.tryRenderTimeSlots();
            },
            error: () => alert('Failed to load specialists. Please try again.')
        });
    }

    tryRenderTimeSlots() {
        if (this.selectedDate && this.selectedSpecialist) {
            this.renderTimeSlots();
        }
    }

    updateService() {
        $.ajax({
            url: 'GetService',
            type: 'GET',
            
            dataType: 'json',
            success: (response) => {
                const $select = $('#serviceSelect');
                $select.find('option:not(:first)').remove();

                response.forEach(service => {
                    const option = $('<option>')
                        .val(service.ServiceId)
                        .text(`${service.ServiceType} ($${service.Charge})`)
                        .attr('data-price', service.Charge);

                    $select.append(option);
                });
            }
        });
        
        this.selectedService = $('#serviceSelect').val();
        this.updateTotalPrice();
    }

    updateTotalPrice() {
        const specialistPrice = parseInt($('#specialistSelect option:selected').data('price')) || 0;
        const servicePrice = parseInt($('#serviceSelect option:selected').data('price')) || 0;
        const total = specialistPrice + servicePrice;
        $('#totalPrice').text(`$${Math.max(0, total)}`);
    }

    updateBookingDetails() {
        if (this.selectedDate) {
            const date = new Date(this.selectedDate);
            $('#bookingDate').text(date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
        } else $('#bookingDate').text('Not selected');

        $('#bookingTime').text(
            this.selectedTime.length > 0
                ? this.selectedTime.join(', ')
                : 'Not selected'
        );

    }

    updateBookingStatus() {
        const statusElement = $('#bookingStatus');
        const bookingButton = $('#bookingButton');

        if (!this.selectedDate) {
            statusElement.text('Please select a date to continue');
            bookingButton.prop('disabled', true);
        } else if (!this.selectedTime || this.selectedTime.length === 0) {
            statusElement.text('Please select a time slot');
            bookingButton.prop('disabled', true);
        } else if (!this.selectedSpecialist) {
            statusElement.text('Please select a specialist');
            bookingButton.prop('disabled', true);
        } else if (!this.validateForm()) {
            statusElement.text('Please fill in all required information');
            bookingButton.prop('disabled', true);
        } else {
            statusElement.text('Ready to book your appointment');
            bookingButton.prop('disabled', false);
        }
    }

    validateForm() {
        const name = $('#customerName').val().trim();
        const phone = $('#customerPhone').val().trim();
        const email = $('#customerEmail').val().trim();
        return name && phone && email && this.isValidEmail(email);
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    completeBooking() {
        if (!this.validateForm()) {
            alert('Please fill in all required information correctly.');
            return;
        }

        const bookingData = {
            Date: this.selectedDate,
            Time: this.selectedTime,
            Specialist: parseInt(this.selectedSpecialist),
            Service: parseInt(this.selectedService),
            Customer: {
                Name: $('#customerName').val(),
                Phone: $('#customerPhone').val(),
                Email: $('#customerEmail').val()
            },
            TotalPrice: $('#totalPrice').text(),
            Notes: $('#notes').val()
        };

        console.log(bookingData, 'hello');

        const $button = $('#bookingButton');
        const originalText = $button.text();
        $button.text('Processing...').prop('disabled', true);

        $.ajax({
            url: 'BookAppointment',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(bookingData),
            success: (response) => {
                alert(`Booking confirmed!\n\nDate: ${new Date(this.selectedDate).toLocaleDateString()}\nTime: ${this.selectedTime}\nTotal: ${bookingData.TotalPrice}\n\nConfirmation sent to ${bookingData.Customer.Email}`);

                window.location.href = '/home/Form';

                $button.text(originalText).prop('disabled', false);
            },
            error: () => {
                alert('There was an error processing your booking. Please try again.');
                $button.text(originalText).prop('disabled', false);
            }
        });
    }

}

$(document).ready(() => {
    new AppointmentScheduler();
});
