sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/Filter",
    "sap/ui/model/json/JSONModel",
    "test/helper/formatter",
  ],
  function (
    Controller,
    MessageToast,
    MessageBox,
    Filter,
    JSONModel,
    formatter
  ) {
    "use strict";

    /**
     * Controller for the Order Object Page.
     * Handles binding, total calculation, navigation, and user notifications.
     */
    return Controller.extend("test.controller.OrderObjectPage", {
      formatter: formatter,

      /**
       * Initializes the controller, sets up the view model and attaches the route pattern match event.
       */
      onInit: function () {
        // Create a JSONModel for view-specific properties (e.g., totalAmount)
        const oViewModel = new JSONModel({
          totalAmount: "0.00",
        });
        this.getView().setModel(oViewModel, "viewModel");

        // Attach handler for route navigation to this page
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter
          .getRoute("orderObjectPage")
          .attachPatternMatched(this._onObjectMatched, this);
      },

      /**
       * Handles the route pattern matched event.
       * Binds the view to the specific order and triggers total calculation after data is received.
       * @param {sap.ui.base.Event} oEvent - Pattern match event with route arguments
       * @private
       */
      _onObjectMatched: function (oEvent) {
        const sOrderId = oEvent.getParameter("arguments").orderId;
        this.getView().bindElement({
          path: "/Orders(" + sOrderId + ")",
          parameters: {
            expand: "Customer,Employee,Shipper,Order_Details/Product",
          },
        });

        // After order data is loaded, calculate total amount
        const oElementBinding = this.getView().getElementBinding();
        if (oElementBinding) {
          oElementBinding.attachDataReceived(
            function (oEvent) {
              this._calculateTotalAmount();
            }.bind(this)
          );
        }
      },

      /**
       * Calculates the total amount of the order by iterating through Order_Details.
       * Sets the result to the viewModel.
       * @private
       */
      _calculateTotalAmount: function () {
        const oView = this.getView();
        const oContext = oView.getBindingContext();
        const oModel = oView.getModel();

        if (!oContext) {
          return;
        }

        // Get references to order details
        const aOrderDetailsRefs = oContext.getProperty("Order_Details");
        let fTotalAmount = 0;

        // Loop through order details and calculate the total
        if (aOrderDetailsRefs && aOrderDetailsRefs.length > 0) {
          aOrderDetailsRefs.forEach(function (sRef) {
            const sPath = "/" + sRef;
            const oDetail = oModel.getProperty(sPath);

            if (oDetail) {
              const fUnitPrice = parseFloat(oDetail.UnitPrice) || 0;
              const iQuantity = parseInt(oDetail.Quantity, 10) || 0;
              const fDiscount = parseFloat(oDetail.Discount) || 0;
              const fLineTotal = fUnitPrice * iQuantity * (1 - fDiscount);
              fTotalAmount += fLineTotal;
            }
          });
        }
        // Update the viewModel with the calculated total amount
        this.getView()
          .getModel("viewModel")
          .setProperty("/totalAmount", fTotalAmount.toFixed(2));
      },

      /**
       * Navigates back to the Sale Order List page.
       */
      onNavtoSaleOrderList: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo("orders");
      },

      /**
       * Shows a simple toast message.
       */
      onShowToast: function () {
        MessageToast.show("This is a Toast message");
      },

      /**
       * Shows an information message box.
       */
      onShowMessageBox: function () {
        MessageBox.information("This is a Message Box");
      },

      /**
       * Shows a confirmation dialog, and displays a toast if confirmed.
       */
      onShowConfirm: function () {
        MessageBox.confirm("Do you confirm this action?", {
          onClose: function (oAction) {
            if (oAction === MessageBox.Action.OK) {
              MessageToast.show("Confirmed");
            }
          },
        });
      },

      /**
       * Handles click on a product name: fetches product data from OData service
       * and displays the information in a message box. Also sets the data to a "ProductDetail" model.
       * @param {sap.ui.base.Event} oEvent - Product press event
       */
      onProductPress: function (oEvent) {
        const sProductName = oEvent.getSource().getText();
        $.ajax({
          url:
            "https://services.odata.org/V4/Northwind/Northwind.svc/Products?$filter=ProductName eq '" +
            encodeURIComponent(sProductName) +
            "'",
          method: "GET",
          dataType: "json",
          success: function (oData) {
            if (oData && oData.value && oData.value.length > 0) {
              const oProduct = oData.value[0];
              sap.m.MessageBox.information(
                "Product Info:\n" +
                  "ID: " +
                  oProduct.ProductID +
                  "\n" +
                  "Name: " +
                  oProduct.ProductName +
                  "\n" +
                  "Price: " +
                  oProduct.UnitPrice +
                  "\n" +
                  "Stock: " +
                  oProduct.UnitsInStock
              );

              // Set product detail model for potential binding in the view
              const oJSONModel = new sap.ui.model.json.JSONModel(oProduct);
              this.getView().setModel(oJSONModel, "ProductDetail");
            } else {
              sap.m.MessageBox.warning("Product not found in the service");
            }
          }.bind(this),

          error: function (xhr, status, error) {
            sap.m.MessageBox.error(
              "Error fetching product: " + xhr.status + " " + xhr.statusText
            );
          },
        });
      },
    });
  }
);