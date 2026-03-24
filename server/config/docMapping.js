const DRIVE_FOLDER_ID = "1qKEvZp_84ZmBIjUQeeVt-7y5brn0z3Uw";

// Maps Google Doc ID → Salesforce account names that the doc covers.
// A single doc can cover multiple accounts (e.g., Motiva doc covers 3 SF accounts).
const DOC_ID_TO_ACCOUNTS = {
  "1wmcjyW5OJGXUwZJNwysDGSGHcOLUIxm_XGbM_P9B7ik": [
    "Motiva",
  ],
  "1q6_tauqxq196a01SjWbbO88L66QD0-RoryjWXPBUPAk": [
    "ArcelorMittal Brasil (Planos)",
  ],
  "11LHkwjv-o8K4CugyEM6W42MPsL7e5Grv4Qao0EPocaY": [
    "Volkswagen do Brasil",
  ],
  "14G4Zn8sXafb_0PI6BHfzzNiWDhrPlu2-ysoWgUzwJ14": [
    "Votorantim Cimentos",
  ],
  "1VCdSWp9vE4w6Mp4GAI-gMk8pDY3x7dPttki8BUJ6h20": [
    "CBA - Companhia Brasileira de Alumínio",
  ],
  "1aHsTSqSY1uGfoI33bOkRlr3BuSRXFs8i5WC8x_Wghgs": [
    "Votorantim VSA",
  ],
  "1k--LV8CbCWTbHPCypCwffPwy-xEOO4XJ6swFt94Y0Kc": [
    "Scania Brasil",
  ],
  "1muYmwjtpgIhCo68hLK_P22DSOHtb0xgkPe6_S4Da1Xo": [
    "Lots Group Brasil",
  ],
};

// Legacy export — kept for googleDocs/googleCalendar/accountInsights services
const DOCS = [];

module.exports = { DRIVE_FOLDER_ID, DOC_ID_TO_ACCOUNTS, DOCS };
