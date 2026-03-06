/**
 * Run this function ONCE in the editor to authorize Google Drive permissions.
 * Click "Run", then "Review Permissions".
 */
function setup_auth() {
  // Force write permission request
  var testFile = DriveApp.createFile("temp_auth_check.txt", "Access Check");
  testFile.setTrashed(true);
  SpreadsheetApp.getActiveSpreadsheet();
  console.log("Authorization successful! Write permissions granted. Now Deploy > New Version.");
}

function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = sheet.getDataRange().getValues();
    var emailToCheck = e.parameter.email;
    
    if (!emailToCheck) {
       return ContentService.createTextOutput(JSON.stringify({ 
         "valid": false, 
         "error": "No email provided" 
       })).setMimeType(ContentService.MimeType.JSON);
    }
    
    // Columns (0-indexed based on data array):
    // Email: 2
    // Events Selected: 7
    // Status: 10
    
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      // Safely handle potential empty/non-string cells
      var email = row[2] ? String(row[2]).trim().toLowerCase() : "";
      
      if (email === String(emailToCheck).trim().toLowerCase()) {
        
        var events = row[7] ? String(row[7]).toLowerCase() : "";
        var status = row[10] ? String(row[10]).toLowerCase() : ""; // "Pending", "Verified", "Rejected"
        
        // Check specifically for "Crossword" event
        if (events.includes("blind typing") && status === "verified") {
           return ContentService.createTextOutput(JSON.stringify({ 
            "valid": true, 
            "name": row[1] 
          })).setMimeType(ContentService.MimeType.JSON);
        } else {
           return ContentService.createTextOutput(JSON.stringify({ 
            "valid": false,
            "error": "Registration not verified or 'Blind Typing' event not selected." 
          })).setMimeType(ContentService.MimeType.JSON);
        }
      }
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      "valid": false,
      "error": "Email not found in registration records." 
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ 
      "valid": false,
      "error": "Server error: " + err.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    // 1. Parse the incoming JSON data
    // The fetch request sends data as a string body
    var requestData = JSON.parse(e.postData.contents);
    
    // 2. Open the Spreadsheet
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // 3. Create Headers if they don't exist (Runs only on first setup)
    var lastRow = sheet.getLastRow();
    if (lastRow === 0) {
      var headers = ["Timestamp", "Name", "Email", "Phone", "College", "Department", "Year", "Events Selected", "Transaction ID", "Payment Proof", "Status"];
      sheet.appendRow(headers);
      // Optional: Style the headers
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#d9d9d9");
      lastRow = 1; // Update lastRow after adding headers
    }
    
    // 4. Check for duplicate email
    if (lastRow > 1) {
      // Get all emails in column C (3rd column)
      // getRange(startRow, startCol, numRows, numCols)
      var emailRange = sheet.getRange(2, 3, lastRow - 1, 1);
      var emailValues = emailRange.getValues(); // Returns 2D array [[email1], [email2], ...]
      
      var newEmail = requestData.email.toString().trim().toLowerCase();
      
      for (var i = 0; i < emailValues.length; i++) {
        var existingEmail = emailValues[i][0].toString().trim().toLowerCase();
        if (existingEmail === newEmail) {
           return ContentService
            .createTextOutput(JSON.stringify({ "result": "error", "message": "the student is already registed using this email" }))
            .setMimeType(ContentService.MimeType.JSON);
        }
      }
    }

    // 5. Handle File Upload
    var fileUrl = "";
    if (requestData.fileData) {
      var decoded = Utilities.base64Decode(requestData.fileData);
      var blob = Utilities.newBlob(decoded, requestData.mimeType, requestData.fileName);
      
      // Check if folder exists or create it
      var folderName = "Payment Proofs";
      var folderIterator = DriveApp.getFoldersByName(folderName);
      var folder;
      
      if (folderIterator.hasNext()) {
        folder = folderIterator.next();
      } else {
        folder = DriveApp.createFolder(folderName);
      }
      
      var file = folder.createFile(blob);
      fileUrl = file.getUrl();
      
      // Optional: Set file processing permissons if needed, but default is usually fine for owner.
      // To make it viewable by anyone with link: file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    
    // 6. Prepare the row data
    // New Columns: Transaction ID, Payment Proof, Status
    var rowData = [
      new Date(), // Timestamp
      requestData.name,
      requestData.email.toString().toLowerCase(),
      requestData.phone,
      requestData.college,
      requestData.dept,
      requestData.year,
      requestData.events,
      requestData.transactionId, // New
      fileUrl,                   // New
      "Pending"                  // New
    ];
    
    // 7. Append data
    sheet.appendRow(rowData);
    
    // 8. Add Dropdown to the Status Cell (Column 11)
    // Options: Pending, Verified, Rejected
    var statusCell = sheet.getRange(sheet.getLastRow(), 11);
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Pending', 'Verified', 'Rejected'], true)
      .setAllowInvalid(false)
      .build();
    statusCell.setDataValidation(rule);
    
    // 6. Return Success Response
    return ContentService
      .createTextOutput(JSON.stringify({ "result": "success", "row": sheet.getLastRow() }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    // Return Error Response with Debug Info
    var effectiveUser = "Unknown";
    try { effectiveUser = Session.getEffectiveUser().getEmail(); } catch(e) {}
    
    return ContentService
      .createTextOutput(JSON.stringify({ 
        "result": "error", 
        "error": error.toString(),
        "effectiveUser": effectiveUser,
        "tip": "Make sure 'Execute as' is set to 'Me' in deployment."
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
Logger.log(sheet.getLastRow());
Logger.log(sheet.getMaxRows());
