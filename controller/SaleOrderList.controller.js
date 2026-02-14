sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageToast",
    "test/helper/formatter",
  ],
  function (
    Controller,
    Filter,
    FilterOperator,
    Spreadsheet,
    MessageToast,
    formatter
  ) {
    "use strict";
    /**
     * Controller for Sale Order List page.
     * Handles data filtering, grouping, value help dialogs and export.
     */
    return Controller.extend("test.controller.SaleOrderList", {
      formatter: formatter,

      /**
       * Called when the controller is initialized.
       * Sets up table event listeners and model request handlers.
       */
      onInit: function () {
        const oModel = this.getOwnerComponent().getModel();
        const oTable = this.byId("ordersTable");

        // Attach event to update record count after table is updated
        oTable.attachUpdateFinished(this._updateRecordCount.bind(this));

        // Remove busy indicator after model requests
        oModel.attachRequestCompleted(function () {
          oTable.setBusy(false);
        });
        oModel.attachRequestFailed(function () {
          oTable.setBusy(false);
        });
      },

      /**
       * Private function to update the record count text after table is refreshed.
       * @param {sap.ui.base.Event} oEvent - Table update event
       * @private
       */
      _updateRecordCount: function (oEvent) {
        const iCount = oEvent.getParameter("total");
        this.byId("recordCountText").setText("Total Records: " + iCount);
      },

      /**
       * Handles clicking on a table item (order row).
       * Navigates to the Order Object Page
       * @param {sap.ui.base.Event} oEvent - Item press event
       */
      onItemPress: function (oEvent) {
        var oItem = oEvent.getSource();
        var sOrderID = oItem.getBindingContext().getProperty("OrderID");
        this.getOwnerComponent().getRouter().navTo("orderObjectPage", {
          orderId: sOrderID,
        });
      },
      onSortColumn: function (oEvent) {
        var aCustomData = oEvent.getSource().getCustomData();
        var sSortKey = null;
        aCustomData.forEach(function (oData) {
          if (oData.getKey() === "sortKey") {
            sSortKey = oData.getValue();
          }
        });

        if (!sSortKey) {
          sap.m.MessageToast.show("No sort key found!");
          return;
        }

        var oTable = this.byId("ordersTable");
        var oBinding = oTable.getBinding("items");

        if (!this._mSortDirection) {
          this._mSortDirection = {};
        }
        var bAscending = !this._mSortDirection[sSortKey];
        oBinding.sort(new sap.ui.model.Sorter(sSortKey, !bAscending));
        this._mSortDirection[sSortKey] = bAscending;
      },
      /**
       * Opens a value help dialog for selecting a customer.
       * Allows searching by company name or customer ID.
       */
      onCustomerValueHelp: function () {
        const oDialog = new sap.m.SelectDialog({
          title: "Select Customer",
          liveChange: function (oEvent) {
            // Filter customer list by search query
            const sQuery = oEvent.getParameter("value");
            const aFilters = [];
            if (sQuery) {
              aFilters.push(
                new Filter("CompanyName", FilterOperator.Contains, sQuery)
              );
              aFilters.push(
                new Filter("CustomerID", FilterOperator.Contains, sQuery)
              );
            }
            oDialog
              .getBinding("items")
              .filter(
                aFilters.length
                  ? new Filter({ filters: aFilters, and: false })
                  : []
              );
          },
          confirm: function (oEvent) {
            // Set selected customer to input field and store CustomerID
            const oItem = oEvent.getParameter("selectedItem");
            if (oItem) {
              this.byId("customerField").setValue(oItem.getTitle());
              this.byId("customerField").data(
                "CustomerID",
                oItem.getDescription()
              );
            }
          }.bind(this),
          cancel: function () {
            oDialog.close();
          },
        });

        // Bind customers to dialog items
        oDialog.bindAggregation("items", {
          path: "/Customers",
          parameters: { select: "CustomerID,CompanyName" },
          template: new sap.m.StandardListItem({
            title: "{CompanyName}",
            description: "{CustomerID}",
          }),
        });

        this.getView().addDependent(oDialog);
        oDialog.open("");
      },

      /**
       * Opens a value help dialog for selecting an employee.
       * Allows searching by first name, last name, or employee ID.
       */
      onEmployeeValueHelp: function () {
        const oDialog = new sap.m.SelectDialog({
          title: "Select Employee",
          liveChange: function (oEvent) {
            // Filter employee list by search query
            const sQuery = oEvent.getParameter("value");
            const aFilters = [];
            if (sQuery) {
              aFilters.push(
                new Filter("FirstName", FilterOperator.Contains, sQuery)
              );
              aFilters.push(
                new Filter("LastName", FilterOperator.Contains, sQuery)
              );
              aFilters.push(
                new Filter("EmployeeID", FilterOperator.Contains, sQuery)
              );
            }
            oDialog
              .getBinding("items")
              .filter(
                aFilters.length
                  ? new Filter({ filters: aFilters, and: false })
                  : []
              );
          },
          confirm: function (oEvent) {
            // Set selected employee to input field and store EmployeeID
            const oItem = oEvent.getParameter("selectedItem");
            if (oItem) {
              const sFullName = oItem.getTitle();
              this.byId("employeeField").setValue(sFullName);
              this.byId("employeeField").data(
                "EmployeeID",
                oItem.getDescription()
              );
            }
          }.bind(this),
          cancel: function () {
            oDialog.close();
          },
        });

        // Bind employees to dialog items
        oDialog.bindAggregation("items", {
          path: "/Employees",
          parameters: { select: "EmployeeID,FirstName,LastName" },
          template: new sap.m.StandardListItem({
            title: "{= ${FirstName} + ' ' + ${LastName} }",
            description: "{EmployeeID}",
          }),
        });

        this.getView().addDependent(oDialog);
        oDialog.open("");
      },

      /**
       * Filters the order table based on the input fields:
       * customer, employee, order date and shipped date ranges.
       * Shows a message with the number of filters applied.
       */
      onSearch: function () {
        const oTable = this.byId("ordersTable");
        const oBinding = oTable.getBinding("items");
        const aFilters = [];

        // Filter by customer
        const sCustomerID = this.byId("customerField").data("CustomerID");
        const sCustomerName = this.byId("customerField").getValue();
        if (sCustomerID && sCustomerName) {
          aFilters.push(
            new Filter("CustomerID", FilterOperator.EQ, sCustomerID)
          );
        } else if (sCustomerName) {
          aFilters.push(
            new Filter(
              "Customer/CompanyName",
              FilterOperator.Contains,
              sCustomerName
            )
          );
        } else {
          this.byId("customerField").data("CustomerID", null);
        }

        // Filter by employee
        const sEmployeeID = this.byId("employeeField").data("EmployeeID");
        const sEmployeeName = this.byId("employeeField").getValue();
        if (sEmployeeID && sEmployeeName) {
          aFilters.push(
            new Filter("EmployeeID", FilterOperator.EQ, sEmployeeID)
          );
        } else if (sEmployeeName) {
          aFilters.push(
            new Filter(
              "Employee/FirstName",
              FilterOperator.Contains,
              sEmployeeName
            )
          );
        } else {
          this.byId("employeeField").data("EmployeeID", null);
        }

        // Filter by order date range
        const oOrderDateFrom = this.byId("orderDateRange").getDateValue();
        const oOrderDateTo = this.byId("orderDateRange").getSecondDateValue();
        if (oOrderDateFrom && oOrderDateTo) {
          aFilters.push(
            new Filter(
              "OrderDate",
              FilterOperator.BT,
              oOrderDateFrom,
              oOrderDateTo
            )
          );
        }

        // Filter by shipped date range
        const oShippedDateFrom = this.byId("shippedDateRange").getDateValue();
        const oShippedDateTo =
          this.byId("shippedDateRange").getSecondDateValue();
        if (oShippedDateFrom && oShippedDateTo) {
          aFilters.push(
            new Filter(
              "ShippedDate",
              FilterOperator.BT,
              oShippedDateFrom,
              oShippedDateTo
            )
          );
        }

        // Apply filters to table binding
        oBinding.filter(aFilters.length ? aFilters : []);
        MessageToast.show("Applied " + aFilters.length + " filter(s)");
      },

      /**
       * Opens a dialog to group or filter the orders by condition.
       * Allows grouping by customer, employee, or delivery status.
       */
      onGroupbywithCondition: function () {
        const oTable = this.byId("ordersTable");
        const oBinding = oTable.getBinding("items");
        const that = this;

        const oDialog = new sap.m.SelectDialog({
          title: "Group By",
          items: [
            new sap.m.StandardListItem({
              title: "Reset Grouping",
              customData: [
                new sap.ui.core.CustomData({ key: "field", value: "NONE" }),
              ],
            }),
            new sap.m.StandardListItem({
              title: "Customer Name",
              customData: [
                new sap.ui.core.CustomData({
                  key: "field",
                  value: "Customer/CompanyName",
                }),
              ],
            }),
            new sap.m.StandardListItem({
              title: "Employee Name",
              customData: [
                new sap.ui.core.CustomData({
                  key: "field",
                  value: "Employee/FirstName",
                }),
              ],
            }),
            new sap.m.StandardListItem({
              title: "Delivery Status (All)",
              customData: [
                new sap.ui.core.CustomData({
                  key: "field",
                  value: "ShippedDate",
                }),
              ],
            }),
            new sap.m.StandardListItem({
              title: "Delivery Status: Pending",
              customData: [
                new sap.ui.core.CustomData({ key: "field", value: "Pending" }),
              ],
            }),
            new sap.m.StandardListItem({
              title: "Delivery Status: Delivered",
              customData: [
                new sap.ui.core.CustomData({
                  key: "field",
                  value: "Delivered",
                }),
              ],
            }),
          ],
          confirm: function (oEvt) {
            // Get the selected grouping/filtering field
            const sField = oEvt
              .getParameter("selectedItem")
              .getCustomData()[0]
              .getValue();

            let oSorter;
            if (sField === "NONE") {
              oBinding.sort(null);
              oBinding.filter([]);
              sap.m.MessageToast.show("Grouping/Filtering reset!");
              return;
            }
            if (
              sField === "Customer/CompanyName" ||
              sField === "Employee/FirstName"
            ) {
              // Group by customer or employee
              oSorter = new sap.ui.model.Sorter(sField, false, function (
                oContext
              ) {
                const sKey = oContext.getProperty(sField);
                return { key: sKey, text: sKey };
              });
            } else if (sField === "ShippedDate") {
              // Group by delivery status (all)
              oSorter = new sap.ui.model.Sorter("ShippedDate", false, function (
                oContext
              ) {
                const sDate = oContext.getProperty("ShippedDate");
                const sStatus = that.formatter.deliveryStatus(sDate);
                return { key: sStatus, text: sStatus };
              });
            } else if (sField === "Pending" || sField === "Delivered") {
              // Filter by pending or delivered status
              const bDelivered = sField === "Delivered";
              oBinding.filter([
                new sap.ui.model.Filter(
                  "ShippedDate",
                  bDelivered ? FilterOperator.NE : FilterOperator.EQ,
                  null
                ),
              ]);
              MessageToast.show("Filtered by " + sField);
              return;
            }
            oBinding.sort(oSorter);
          },
        });
        oDialog.open("");
      },

      /**
       * Exports the currently displayed orders to an Excel file.
       * Uses the Spreadsheet API to generate the file.
       */
      onExportExcel: function () {
        const oTable = this.byId("ordersTable");
        const oBinding = oTable.getBinding("items");
        const aCols = [
          { label: "Customer Name", property: "Customer/CompanyName" },
          { label: "Employee Name", property: "Employee/FirstName" },
          {
            label: "Order Date",
            property: "OrderDate",
            type: "date",
            format: "ddMMyy",
          },
          {
            label: "Required Date",
            property: "RequiredDate",
            type: "date",
            format: "ddMMyy",
          },
          {
            label: "Shipped Date",
            property: "ShippedDate",
            type: "date",
            format: "ddMMyy",
          },
          { label: "Freight", property: "Freight" },
          { label: "Ship Name", property: "ShipName" },
          { label: "Ship Address", property: "ShipAddress" },
          { label: "Ship City", property: "ShipCity" },
          { label: "Ship Region", property: "ShipRegion" },
          { label: "Ship Country", property: "ShipCountry" },
        ];
        const oSettings = {
          workbook: { columns: aCols },
          dataSource: oBinding,
          fileName: "SalesOrders.xlsx",
        };
        const oSpreadsheet = new Spreadsheet(oSettings);
        oSpreadsheet
          .build()
          .then(function () {
            MessageToast.show("Export finished");
          })
          .finally(function () {
            oSpreadsheet.destroy();
          });
      },
    });
  }
);
