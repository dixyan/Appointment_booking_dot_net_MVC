$(document).ready(function () {
    $('#gridContainer').dxDataGrid({
        dataSource: "/Home/GetAppointmentData",
        columns: [
            {
                caption: "S/N",
                width: 70,
                allowEditing: false,
                cellTemplate: function (container, options) {
                    const dataGrid = $("#gridContainer").dxDataGrid("instance");
                    const pageIndex = dataGrid.pageIndex();
                    const pageSize = dataGrid.pageSize();
                    const serialNumber = pageIndex * pageSize + options.rowIndex + 1;
                    container.text(serialNumber);
                }
            },
            { dataField: "Id", visible: false },

            { dataField: "CustomerName", caption: "Customer Name" },
            { dataField: "CustomerPhone", caption: "Customer Phone" },
            { dataField: "CustomerEmail", caption: "Customer Email" },

            { dataField: "SpecialistName", caption: "Specialist Name" },
            { dataField: "Speciality", caption: "Speciality" },

            { dataField: "ServiceType", caption: "Service Type" },

            { dataField: "AppointmentDate", caption: "Date", dataType: "date" },
            { dataField: "StartTime", caption: "Start Time", dataType: "string" },
            { dataField: "EndTime", caption: "End Time", dataType: "string" },
            { dataField: "TotalPrice", caption: "Total Price", dataType: "number", format: { style: "currency", currency: "USD" } },
            { dataField: "Status", caption: "Status" },
            { dataField: "Notes", caption: "Notes" }
        ],
        showBorders: true,
    });

});


//$("#gridContainer").dxDataGrid({
//    dataSource: "/Home/GetAppointmentData",
//    showBorders: true,
//    columnAutoWidth: true,
//    allowColumnResizing: true,
//    columns: [
//        {
//            caption: "S/N",
//            width: 70,
//            allowEditing: false,
//            cellTemplate: function (container, options) {
//                const dataGrid = $("#gridContainer").dxDataGrid("instance");
//                const pageIndex = dataGrid.pageIndex();
//                const pageSize = dataGrid.pageSize();
//                const serialNumber = pageIndex * pageSize + options.rowIndex + 1;
//                container.text(serialNumber);
//            }
//        },
//        { dataField: "Id", visible: false },

//        { dataField: "CustomerName", caption: "Customer Name" },
//        { dataField: "CustomerPhone", caption: "Customer Phone" },
//        { dataField: "CustomerEmail", caption: "Customer Email" },

//        { dataField: "SpecialistName", caption: "Specialist Name" },
//        { dataField: "Speciality", caption: "Speciality" },

//        { dataField: "ServiceType", caption: "Service Type" },

//        { dataField: "AppointmentDate", caption: "Date", dataType: "date" },
//        { dataField: "StartTime", caption: "Start Time", dataType: "string" },
//        { dataField: "EndTime", caption: "End Time", dataType: "string" },
//        { dataField: "TotalPrice", caption: "Total Price", dataType: "number", format: { style: "currency", currency: "USD" } },
//        { dataField: "Status", caption: "Status" },
//        { dataField: "Notes", caption: "Notes" }
//    ],
//    paging: { pageSize: 10 },
//    pager: {
//        showPageSizeSelector: true,
//        allowedPageSizes: [5, 10, 20],
//        showInfo: true
//    },
//    //filterRow: { visible: true, applyFilter: "auto" },
//    //searchPanel: { visible: true, placeholder: "Search..." },
//    sorting: { mode: "multiple" }
//});