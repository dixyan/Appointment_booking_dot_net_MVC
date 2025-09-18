class AppointmentScheduler {
    constructor() {
        this.selectedDate = null;
        this.selectedTime = [];
        this.selectedSpecialist = null;
        this.selectedService = null;

        this.init();
    }

    parseTime(timeStr) {
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + m;
    }

    formatTime(minutes) {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const hour12 = h % 12 || 12;
        return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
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
                document.querySelectorAll('.fc-daygrid-day.selected').forEach(day => day.classList.remove('selected'));
                info.dayEl.classList.add('selected');
                this.selectDate(info.dateStr);
            },
            validRange: (nowDate) => ({ start: nowDate })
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

    tryRenderTimeSlots() {
        if (this.selectedDate && this.selectedSpecialist && this.selectedService) {
            this.renderTimeSlots();
        }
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

        const serviceTime = parseInt($('#serviceSelect option:selected').data('price')) || 30;

        $.ajax({
            url: 'GetAvailableSlots',
            type: 'GET',
            data: { date: this.selectedDate, specialistId: this.selectedSpecialist },
            success: (response) => {
                const workingStart = response.workingHoursStart || "00:00:00";
                const workingEnd = response.workingHoursEnd || "00:00:00";
                const appointments = response.appointments || [];
                const serviceDuration = response.serviceTime || serviceTime;

                const workingStartMinutes = this.parseTime(workingStart);
                const workingEndMinutes = this.parseTime(workingEnd);

                const isSlotBooked = (slotStartMinutes) => {
                    const slotEndMinutes = slotStartMinutes + serviceDuration;
                    return appointments.some(a => {
                        const appStart = this.parseTime(a.appointmentStart);
                        const appEnd = this.parseTime(a.appointmentEnd);
                        return slotStartMinutes < appEnd && slotEndMinutes > appStart;
                    });
                };

                for (let slotMinutes = workingStartMinutes; slotMinutes + serviceDuration <= workingEndMinutes; slotMinutes += serviceDuration) {
                    const timeLabel = this.formatTime(slotMinutes);
                    const $slot = $('<div>')
                        .addClass('time-slot p-1 border rounded text-center text-sm')
                        .text(timeLabel);

                    if (isSlotBooked(slotMinutes)) {
                        $slot.addClass('booked bg-yellow-300').text(`${timeLabel} (Booked)`);
                    } else {
                        $slot.addClass('available cursor-pointer').on('click', () => this.selectTime(timeLabel, $slot));
                    }

                    if (this.selectedTime.includes(timeLabel)) {
                        $slot.addClass('selected bg-green-300');
                    }

                    $timeSlotsContainer.append($slot);
                }
            }
        });
    }

    selectTime(startTime, $element) {
        const serviceDuration = parseInt($('#serviceSelect option:selected').data('price')) || 30;
        const slotInterval = serviceDuration; // assuming each slot = service interval
        const totalSlotsNeeded = Math.ceil(serviceDuration / slotInterval);

        const allSlots = $('#timeSlots .time-slot');
        const startMinutes = this.parseTime(startTime);

        let consecutiveSlots = [];
        for (let i = 0; i < allSlots.length; i++) {
            const $slot = $(allSlots[i]);
            const slotTime = $slot.text().split(' ')[0]; 
            const slotMinutes = this.parseTime(slotTime);

            if (slotMinutes >= startMinutes && !$slot.hasClass('booked')) {
                consecutiveSlots.push($slot);
                if (consecutiveSlots.length === totalSlotsNeeded) break;
            }
        }

        if (consecutiveSlots.length < totalSlotsNeeded) {
            alert('Not enough consecutive slots available for this service.');
            return;
        }

        $('#timeSlots .time-slot.selected').removeClass('selected bg-green-300');
        this.selectedTime = [];

        consecutiveSlots.forEach($slot => {
            $slot.addClass('selected bg-green-300');
            const timeLabel = $slot.text().split(' ')[0];
            this.selectedTime.push(timeLabel);
        });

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

                this.selectedService = $('#serviceSelect').val();
                this.updateTotalPrice();
            }
        });
    }

    updateTotalPrice() {
        const specialistPrice = parseInt($('#specialistSelect option:selected').data('price')) || 0;
        const servicePrice = parseInt($('#serviceSelect option:selected').data('price')) || 0;
        $('#totalPrice').text(`$${Math.max(0, specialistPrice + servicePrice)}`);
    }

    updateBookingDetails() {
        if (this.selectedDate) {
            const date = new Date(this.selectedDate);
            $('#bookingDate').text(date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
        } else $('#bookingDate').text('Not selected');

        $('#bookingTime').text(this.selectedTime.length > 0
            ? `${this.selectedTime[0]} - ${this.selectedTime[this.selectedTime.length - 1]}`
            : 'Not selected');
    }

    updateBookingStatus() {
        const statusElement = $('#bookingStatus');
        const bookingButton = $('#bookingButton');

        if (!this.selectedDate) {
            statusElement.text('Please select a date to continue');
            bookingButton.prop('disabled', true);
        } else if (!this.selectedTime.length) {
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

        const serviceTime = parseInt($('#serviceSelect option:selected').data('price')) || 30;
        const slotInterval = serviceTime;
        const startSlot = this.selectedTime[0];
        const startMinutes = this.parseTime(startSlot);
        const endMinutes = startMinutes + slotInterval * this.selectedTime.length;
        const endSlot = this.formatTime(endMinutes);

        const bookingData = {
            Date: this.selectedDate,
            StartTime: startSlot,
            EndTime: endSlot,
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

        const $button = $('#bookingButton');
        const originalText = $button.text();
        $button.text('Processing...').prop('disabled', true);

        $.ajax({
            url: 'BookAppointment',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(bookingData),
            success: (response) => {
                alert(`Booking confirmed!\n\nDate: ${new Date(this.selectedDate).toLocaleDateString()}\nTime: ${startSlot} - ${endSlot}\nTotal: ${bookingData.TotalPrice}\n\nConfirmation sent to ${bookingData.Customer.Email}`);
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
