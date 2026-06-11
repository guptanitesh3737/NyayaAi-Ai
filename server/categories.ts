export interface ApiCategory {
  id: string;
  en: string;
  ne: string;
}

export const API_CATEGORIES: ApiCategory[] = [
  { id: "labour", en: "Labour Rights", ne: "श्रम अधिकार" },
  { id: "property", en: "Property & Land", ne: "सम्पत्ति र भूमि" },
  { id: "criminal", en: "Criminal Law", ne: "फौजदारी कानून" },
  { id: "consumer", en: "Consumer Rights", ne: "उपभोक्ता अधिकार" },
  { id: "women", en: "Women & Children Rights", ne: "महिला तथा बालबालिका अधिकार" },
  { id: "constitution", en: "Constitutional Rights", ne: "संवैधानिक अधिकार" },
  { id: "government", en: "Government Procedures", ne: "सरकारी प्रक्रियाहरू" },
  { id: "family", en: "Family Law", ne: "पारिवारिक कानून" },
  { id: "business", en: "Business Law", ne: "व्यवसाय कानून" },
  { id: "tax", en: "Tax Law", ne: "कर कानून" },
];
