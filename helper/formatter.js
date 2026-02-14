sap.ui.define([], function () {
  "use strict";
  return {
    deliveryIcon: function (sShippedDate) {
      if (!sShippedDate) {
        return "sap-icon://pending";
      }
      var oDate = new Date(sShippedDate);
      return oDate <= new Date() ? "sap-icon://accept" : "sap-icon://pending";
    },

    deliveryState: function (sShippedDate) {
      // chỉ giữ một hàm duy nhất
      return sShippedDate ? "Success" : "Warning";
    },

    deliveryStatus: function (sShippedDate) {
      return sShippedDate ? "Delivered" : "Pending";
    },

    discountState: function (fDiscount) {
      if (fDiscount <= 0.15) return "Warning"; // vàng
      if (fDiscount <= 0.2) return "Information"; // xanh dương
      if (fDiscount <= 0.25) return "Success"; // xanh lá
      return "None";
    },

    formatEmployeePhoto: function (photoData) {
      if (!photoData) {
        return "sap-icon://person";
      }
      try {
        var binaryString = atob(photoData);
        var bytes = new Uint8Array(binaryString.length);
        for (var i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        var bmpData = bytes.slice(78); // bỏ OLE header
        var bmpBase64 = btoa(String.fromCharCode.apply(null, bmpData));
        return "data:image/bmp;base64," + bmpBase64;
      } catch (e) {
        return "sap-icon://person";
      }
    },
  };
});
