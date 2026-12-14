"use client";

import { useEffect } from "react";

export type Language = "en" | "hi";

const hi: Record<string, string> = {
  "AgriSphere — Intelligence for Every Acre": "AgriSphere — हर एकड़ के लिए बुद्धिमत्ता",
  "Home": "होम", "Crop Recommendation": "फसल सुझाव", "Disease Detection": "रोग पहचान",
  "Weather": "मौसम", "Dashboard": "डैशबोर्ड", "Team": "टीम", "About": "परिचय",
  "Get recommendation": "सुझाव प्राप्त करें", "Get crop recommendation": "फसल सुझाव प्राप्त करें",
  "AgriSphere home": "AgriSphere होम", "Aerial view of cultivated fields at sunrise": "सूर्योदय के समय खेती वाले खेतों का हवाई दृश्य",
  "Detect crop disease": "फसल रोग पहचानें", "Use light mode": "लाइट मोड उपयोग करें",
  "Use dark mode": "डार्क मोड उपयोग करें", "Open menu": "मेनू खोलें", "Main navigation": "मुख्य नेविगेशन",
  "Development demo mode is enabled. Production should use the FastAPI backend.": "डेवलपमेंट डेमो मोड चालू है। प्रोडक्शन में FastAPI बैकएंड का उपयोग करें।",
  "AI-powered agricultural intelligence": "एआई-संचालित कृषि बुद्धिमत्ता",
  "Grow Smarter.": "समझदारी से उगाएँ।", "Decide Better.": "बेहतर निर्णय लें।", "Farm with AI.": "एआई के साथ खेती करें।",
  "AgriSphere connects your farm location to live weather, combines it with your soil test, and runs the team's trained crop model.": "AgriSphere आपके खेत के स्थान को लाइव मौसम से जोड़ता है, उसे मिट्टी परीक्षण से मिलाता है और टीम के प्रशिक्षित फसल मॉडल को चलाता है।",
  "AgriSphere Intelligence": "AgriSphere बुद्धिमत्ता", "MODELS CONNECTED": "मॉडल जुड़े हैं",
  "Soil": "मिट्टी", "Location": "स्थान", "Real model output": "वास्तविक मॉडल परिणाम",
  "Farmer-friendly SHAP": "किसान-अनुकूल SHAP", "Start here": "यहाँ से शुरू करें",
  "Choose your workflow": "अपनी प्रक्रिया चुनें",
  "Crop recommendation and disease detection are independent tools with different inputs.": "फसल सुझाव और रोग पहचान अलग-अलग इनपुट वाले स्वतंत्र उपकरण हैं।",
  "Find the Right Crop": "सही फसल खोजें",
  "Select the farm, retrieve weather automatically, then enter only N, P, K and pH from your soil test.": "खेत चुनें, मौसम अपने आप प्राप्त करें, फिर मिट्टी परीक्षण से केवल N, P, K और pH दर्ज करें।",
  "Farm location": "खेत का स्थान", "Weather + soil": "मौसम + मिट्टी", "Crop result": "फसल परिणाम",
  "Start recommendation": "सुझाव शुरू करें", "Check Crop Health": "फसल का स्वास्थ्य जाँचें",
  "Upload a crop image directly to Member 2's MobileNetV2 model. No location, weather or soil setup is required.": "फसल की तस्वीर सीधे सदस्य 2 के MobileNetV2 मॉडल में अपलोड करें। स्थान, मौसम या मिट्टी की जानकारी आवश्यक नहीं है।",
  "Upload photo": "तस्वीर अपलोड करें", "Advice": "सलाह", "Upload crop image": "फसल की तस्वीर अपलोड करें",
  "Responsibility preserved": "जिम्मेदारियाँ सुरक्षित", "One connected crop decision path": "फसल निर्णय की एक जुड़ी हुई प्रक्रिया",
  "Farm coordinates + boundary": "खेत के निर्देशांक + सीमा", "Open-Meteo + risk models": "Open-Meteo + जोखिम मॉडल",
  "Farmer": "किसान", "Crop model + SHAP": "फसल मॉडल + SHAP",
  "Temperature": "तापमान", "Humidity": "आर्द्रता", "30-day rainfall": "30-दिन की वर्षा",
  "Wind at 2 m": "2 मीटर पर हवा", "Pressure": "दबाव", "Solar radiation": "सौर विकिरण",
  "Member 3 risk assessment": "सदस्य 3 जोखिम आकलन", "Drought:": "सूखा:", "Heavy rainfall:": "अत्यधिक वर्षा:",
  "Extreme cold:": "अत्यधिक ठंड:", "Overall Risk:": "कुल जोखिम:", "Model Accuracy": "मॉडल सटीकता",
  "Member 3 model accuracy": "सदस्य 3 मॉडल सटीकता", "Enter a value between": "मान दर्ज करें",
  "and": "और", "Required": "आवश्यक",
  "Location permission was denied or unavailable. Select the farm manually on the map.": "स्थान की अनुमति अस्वीकृत या अनुपलब्ध है। मानचित्र पर खेत का स्थान स्वयं चुनें।",
  "Select the farm on the map, enter coordinates, or use GPS first.": "पहले मानचित्र पर खेत चुनें, निर्देशांक दर्ज करें या GPS का उपयोग करें।",
  "Add at least three boundary points or clear the unfinished boundary.": "कम से कम तीन सीमा बिंदु जोड़ें या अधूरी सीमा हटाएँ।",
  "Unable to save this farm and retrieve weather.": "खेत सहेजा नहीं जा सका और मौसम प्राप्त नहीं हुआ।",
  "Crop prediction failed.": "फसल पूर्वानुमान विफल रहा।", "Suitability check failed.": "उपयुक्तता जाँच विफल रही।",
  "What-if analysis failed.": "परिवर्तन विश्लेषण विफल रहा।", "Find the right crop for your farm": "अपने खेत के लिए सही फसल खोजें",
  "Location → Member 3 weather → farmer soil test → Member 1 crop model.": "स्थान → सदस्य 3 का मौसम → किसान का मिट्टी परीक्षण → सदस्य 1 का फसल मॉडल।",
  "Recommendation progress": "सुझाव की प्रगति", "Step 1 of 4": "चरण 1 में से 4", "Step 2 of 4": "चरण 2 में से 4", "Step 3 of 4": "चरण 3 में से 4",
  "Select the actual farm location": "खेत का वास्तविक स्थान चुनें",
  "Your device location is only a starting point. Click the farm on the Google satellite map or draw its boundary.": "आपके डिवाइस का स्थान केवल शुरुआती बिंदु है। Google सैटेलाइट मानचित्र पर खेत चुनें या उसकी सीमा बनाएँ।",
  "Use my current location": "मेरा वर्तमान स्थान उपयोग करें", "Finish drawing": "सीमा बनाना पूरा करें",
  "Draw boundary": "सीमा बनाएँ", "Clear boundary": "सीमा हटाएँ", "Latitude": "अक्षांश", "Longitude": "देशांतर",
  "Farm's north/south coordinate": "खेत का उत्तर/दक्षिण निर्देशांक", "Farm's east/west coordinate": "खेत का पूर्व/पश्चिम निर्देशांक",
  "✓ Farm location selected": "✓ खेत का स्थान चुना गया", "Click the map to select your farm": "खेत चुनने के लिए मानचित्र पर क्लिक करें",
  "Boundary optional": "सीमा वैकल्पिक है", "Draw at least 3 points to calculate area": "क्षेत्रफल के लिए कम से कम 3 बिंदु बनाएँ",
  "Fetching farm weather…": "खेत का मौसम प्राप्त हो रहा है…", "Confirm farm & get weather": "खेत की पुष्टि करें और मौसम पाएँ",
  "Weather for your selected farm": "चुने गए खेत का मौसम", "elevation": "ऊँचाई", "Change farm": "खेत बदलें",
  "Enter soil test": "मिट्टी परीक्षण दर्ज करें", "Enter soil information": "मिट्टी की जानकारी दर्ज करें",
  "Enter your soil test values or select a soil type. Weather and location are already supplied by Member 3.": "मिट्टी परीक्षण के मान दर्ज करें या मिट्टी का प्रकार चुनें। मौसम और स्थान सदस्य 3 द्वारा पहले ही दिए गए हैं।",
  "How would you like to provide soil data?": "आप मिट्टी की जानकारी कैसे देना चाहेंगे?",
  "Enter Soil Values Manually": "मिट्टी के मान स्वयं दर्ज करें", "Select Soil Type": "मिट्टी का प्रकार चुनें",
  "Missing soil measurements are never silently guessed. Use a recent soil test.": "गायब मिट्टी मानों का अनुमान नहीं लगाया जाता। हाल का मिट्टी परीक्षण उपयोग करें।",
  "Select soil type": "मिट्टी का प्रकार चुनें", "Back to weather": "मौसम पर वापस जाएँ",
  "Alluvial": "जलोढ़", "Black": "काली", "Red & Yellow": "लाल और पीली", "Laterite": "लैटेराइट",
  "Arid/Desert": "शुष्क/रेगिस्तानी", "Forest & Mountain": "वन और पर्वतीय",
  "Saline & Alkaline": "लवणीय और क्षारीय", "Peaty & Marshy": "पीटयुक्त और दलदली",
  "Running Member 1 model…": "सदस्य 1 मॉडल चल रहा है…", "Actual Member 1 result": "सदस्य 1 का वास्तविक परिणाम",
  "model score": "मॉडल स्कोर", "Actual ranked probabilities": "वास्तविक क्रमबद्ध संभावनाएँ", "Top five crops": "शीर्ष पाँच फसलें",
  "Can I grow this crop?": "क्या मैं यह फसल उगा सकता हूँ?", "Check the selected crop against the same model ranking.": "चुनी गई फसल को उसी मॉडल रैंकिंग से जाँचें।",
  "Check crop": "फसल जाँचें", "Rank": "स्थान", "What if rainfall increases 20%?": "यदि वर्षा 20% बढ़ जाए तो क्या होगा?",
  "Run Member 1's existing what-if function; this is not a forecast.": "सदस्य 1 का मौजूदा परिवर्तन विश्लेषण चलाएँ; यह मौसम पूर्वानुमान नहीं है।",
  "Run what-if": "परिवर्तन विश्लेषण चलाएँ", "Change soil values": "मिट्टी के मान बदलें", "Predict Crop Price": "फसल मूल्य का पूर्वानुमान लगाएँ",
  "View dashboard": "डैशबोर्ड देखें", "Current modal price": "वर्तमान सामान्य मूल्य", "Previous price": "पिछला मूल्य",
  "Price two observations ago": "दो अवलोकन पहले का मूल्य", "Price three observations ago": "तीन अवलोकन पहले का मूल्य",
  "3-observation average": "3-अवलोकन औसत", "7-observation average": "7-अवलोकन औसत", "14-observation average": "14-अवलोकन औसत",
  "Crop price prediction failed.": "फसल मूल्य पूर्वानुमान विफल रहा।", "Member 4 crop price model": "सदस्य 4 फसल मूल्य मॉडल",
  "Predict future price for": "भविष्य का मूल्य पूर्वानुमान:",
  "Enter the market and recent price history required by the trained model. The recommended crop is supplied automatically.": "प्रशिक्षित मॉडल के लिए आवश्यक मंडी और हाल के मूल्य दर्ज करें। सुझाई गई फसल अपने आप दी जाती है।",
  "State": "राज्य", "District": "जिला", "Market": "मंडी", "Predicted for": "इसके लिए पूर्वानुमान:",
  "using": "उपयोग की गई", "market inputs.": "मंडी की जानकारी।", "Running price model…": "मूल्य मॉडल चल रहा है…",
  "Predict future price": "भविष्य का मूल्य जानें", "Actual SHAP explanation": "वास्तविक SHAP व्याख्या", "Why": "क्यों",
  "These explain the model's decision—not guaranteed crop growth.": "ये मॉडल के निर्णय को समझाते हैं—फसल की सफलता की गारंटी नहीं देते।",
  "Please choose a JPG, PNG or WebP image.": "कृपया JPG, PNG या WebP तस्वीर चुनें।", "Image size must be below 10 MB.": "तस्वीर 10 MB से छोटी होनी चाहिए।",
  "We couldn't analyze this image.": "हम इस तस्वीर का विश्लेषण नहीं कर सके।", "Independent Disease Workflow": "स्वतंत्र रोग पहचान प्रक्रिया",
  "Check your crop's health": "अपनी फसल का स्वास्थ्य जाँचें",
  "Upload one crop image directly to Member 2's MobileNetV2 model. Location, weather and soil are not required.": "फसल की एक तस्वीर सीधे सदस्य 2 के MobileNetV2 मॉडल में अपलोड करें। स्थान, मौसम और मिट्टी आवश्यक नहीं हैं।",
  "Upload a clear crop image": "फसल की साफ तस्वीर अपलोड करें", "Drag and drop, or choose a photo from your device.": "तस्वीर खींचकर छोड़ें या डिवाइस से चुनें।",
  "Choose image": "तस्वीर चुनें", "JPG, PNG or WebP · Maximum 10 MB": "JPG, PNG या WebP · अधिकतम 10 MB",
  "Selected crop for disease analysis": "रोग विश्लेषण के लिए चुनी गई फसल", "Remove image": "तस्वीर हटाएँ",
  "Running MobileNetV2…": "MobileNetV2 चल रहा है…", "Analyze disease": "रोग का विश्लेषण करें", "Member 2 model connected": "सदस्य 2 मॉडल जुड़ा है",
  "Photo checklist": "तस्वीर जाँच सूची", "Use natural, even lighting": "समान प्राकृतिक रोशनी का उपयोग करें",
  "Focus on one affected leaf": "एक प्रभावित पत्ती पर ध्यान केंद्रित करें", "Keep the leaf large in the frame": "पत्ती को फ्रेम में बड़ा रखें",
  "Avoid blur, shadows and filters": "धुंधलापन, छाया और फ़िल्टर से बचें", "Actual MobileNetV2 output": "वास्तविक MobileNetV2 परिणाम",
  "Predicted class": "अनुमानित वर्ग", "Status": "स्थिति", "Available guidance": "उपलब्ध मार्गदर्शन",
  "Healthy": "स्वस्थ", "Diseased": "रोगग्रस्त", "appears healthy": "स्वस्थ दिखाई देती है",
  "Caterpillar damage is detected on the soybean leaf.": "सोयाबीन की पत्ती पर इल्ली से हुआ नुकसान पाया गया।",
  "Diabrotica Speciosa damage is detected on the soybean leaf.": "सोयाबीन की पत्ती पर डायब्रोटिका स्पेसिओसा से हुआ नुकसान पाया गया।",
  "Open-Meteo forecast": "Open-Meteo पूर्वानुमान", "Seven-day farm forecast": "खेत का सात-दिवसीय पूर्वानुमान",
  "Select and confirm a farm location first.": "पहले खेत का स्थान चुनकर पुष्टि करें।", "Member 3 Weather System": "सदस्य 3 मौसम प्रणाली",
  "Weather data for your selected farm": "चुने गए खेत का मौसम डेटा", "Fetching current farm weather…": "खेत का वर्तमान मौसम प्राप्त हो रहा है…",
  "Select farm location": "खेत का स्थान चुनें", "Live forecast": "लाइव पूर्वानुमान", "Rainfall by day": "प्रतिदिन वर्षा",
  "Confirmed coordinates": "पुष्ट निर्देशांक", "Member 3 feature": "सदस्य 3 विशेषता", "Recommended crop": "सुझाई गई फसल",
  "Member 1 output": "सदस्य 1 परिणाम", "Model score": "मॉडल स्कोर", "No prediction yet": "अभी कोई पूर्वानुमान नहीं",
  "Farm overview": "खेत का अवलोकन", "Your AgriSphere dashboard": "आपका AgriSphere डैशबोर्ड",
  "Only confirmed farm data and actual API/model results appear here.": "यहाँ केवल पुष्ट खेत डेटा और वास्तविक API/मॉडल परिणाम दिखाई देते हैं।",
  "No farm selected yet": "अभी कोई खेत नहीं चुना गया", "Latest actual result": "नवीनतम वास्तविक परिणाम",
  "is the strongest model match.": "मॉडल के अनुसार सबसे उपयुक्त है।", "Run another recommendation": "एक और सुझाव प्राप्त करें",
  "Model Intelligence": "मॉडल बुद्धिमत्ता", "Understand the model, not just its answer": "केवल उत्तर नहीं, मॉडल को समझें",
  "Global model patterns and local SHAP factors explain model behavior—not agricultural causation.": "वैश्विक मॉडल पैटर्न और स्थानीय SHAP कारक मॉडल के व्यवहार को समझाते हैं—कृषि कारण को नहीं।",
  "Delivered feature report": "प्राप्त विशेषता रिपोर्ट", "Leading model drivers": "प्रमुख मॉडल कारक", "Validated Member 1 model": "सत्यापित सदस्य 1 मॉडल",
  "Unseen-location accuracy": "नए स्थानों पर सटीकता", "Macro F1": "मैक्रो F1", "Log loss": "लॉग लॉस", "Holdout samples": "होल्डआउट नमूने",
  "The dataset contains only 20 repeated city locations, so external farm validation remains necessary.": "डेटासेट में केवल 20 दोहराए गए शहर स्थान हैं, इसलिए बाहरी खेत सत्यापन आवश्यक है।",
  "Intelligence for Every Acre": "हर एकड़ के लिए बुद्धिमत्ता", "Four member systems, connected without mixing responsibilities.": "चार सदस्य प्रणालियाँ, जिम्मेदारियाँ मिलाए बिना जुड़ी हुई।",
  "AgriSphere connects farm location, weather, crop recommendation and independent disease detection through one FastAPI integration layer.": "AgriSphere एक FastAPI एकीकरण परत द्वारा खेत स्थान, मौसम, फसल सुझाव और स्वतंत्र रोग पहचान को जोड़ता है।",
  "Crop recommendation": "फसल सुझाव", "The tuned Random Forest, probability ranking and SHAP.": "ट्यून किया गया Random Forest, संभावना रैंकिंग और SHAP।",
  "Disease detection": "रोग पहचान", "Independent MobileNetV2 image classification and supplied advice.": "स्वतंत्र MobileNetV2 तस्वीर वर्गीकरण और उपलब्ध सलाह।",
  "Weather and risk": "मौसम और जोखिम", "Open-Meteo plus drought, rainfall and cold risk models.": "Open-Meteo के साथ सूखा, वर्षा और ठंड जोखिम मॉडल।",
  "Location and integration": "स्थान और एकीकरण", "Map, GPS, boundary, persistence, FastAPI and frontend.": "मानचित्र, GPS, सीमा, संग्रहण, FastAPI और फ्रंटएंड।",
  "Responsible-use note:": "जिम्मेदार उपयोग सूचना:",
  "AgriSphere provides model-based decision support. It does not guarantee crop success, replace soil testing or substitute for qualified local agronomic advice.": "AgriSphere मॉडल-आधारित निर्णय सहायता देता है। यह फसल सफलता की गारंटी, मिट्टी परीक्षण का विकल्प या योग्य स्थानीय कृषि सलाह का स्थान नहीं है।",
  "View model insights": "मॉडल जानकारी देखें", "AgriSphere Team": "AgriSphere टीम", "Meet the team": "टीम से मिलें",
  "AgriSphere team hierarchy": "AgriSphere टीम संरचना", "Mentor": "मार्गदर्शक", "Member 1": "सदस्य 1", "Member 2": "सदस्य 2", "Member 3": "सदस्य 3", "Member 4": "सदस्य 4",
  "Anonymous profile picture": "अनाम प्रोफ़ाइल तस्वीर", "Connected agricultural intelligence with real model outputs.": "वास्तविक मॉडल परिणामों के साथ जुड़ी कृषि बुद्धिमत्ता।",
  "Crop workflow": "फसल प्रक्रिया", "Recommendation": "सुझाव", "Health workflow": "स्वास्थ्य प्रक्रिया", "Important": "महत्वपूर्ण",
  "Decision support only. Combine outputs with soil tests and local agronomic guidance.": "केवल निर्णय सहायता। परिणामों को मिट्टी परीक्षण और स्थानीय कृषि सलाह के साथ उपयोग करें।",
  "Member systems integrated through FastAPI": "सदस्य प्रणालियाँ FastAPI द्वारा एकीकृत", "Loading AgriSphere": "AgriSphere लोड हो रहा है",
  "Google Maps loaded without the required Map library.": "Google Maps आवश्यक Map लाइब्रेरी के बिना लोड हुआ।",
  "Google Maps could not be loaded. Check the API key and its website restrictions.": "Google Maps लोड नहीं हो सका। API कुंजी और वेबसाइट प्रतिबंध जाँचें।",
  "Add VITE_GOOGLE_MAPS_API_KEY to .env to display Member 4's Google Map.": "सदस्य 4 का Google Map दिखाने के लिए .env में VITE_GOOGLE_MAPS_API_KEY जोड़ें।",
  "Selected farm location": "चुना गया खेत स्थान", "Google Maps could not be loaded.": "Google Maps लोड नहीं हो सका।",
  "Member 4 Google farm location and boundary map": "सदस्य 4 का Google खेत स्थान और सीमा मानचित्र",
  "AgriSphere could not complete this request.": "AgriSphere यह अनुरोध पूरा नहीं कर सका।",
  "We couldn't analyze this image. Please try a clearer crop photo.": "हम इस तस्वीर का विश्लेषण नहीं कर सके। कृपया फसल की अधिक साफ तस्वीर लें।",
  "Confidence is relative to this model and is not a guarantee of crop success.": "विश्वास स्तर केवल इस मॉडल से संबंधित है और फसल की सफलता की गारंटी नहीं है।",
  "Model confidence is low; collect additional soil/weather information and seek local agronomic advice.": "मॉडल का विश्वास कम है; मिट्टी और मौसम की अतिरिक्त जानकारी लें तथा स्थानीय कृषि सलाह प्राप्त करें।",
  "Decision support only: model probability is not real-world agricultural certainty.": "केवल निर्णय सहायता: मॉडल की संभावना वास्तविक कृषि निश्चितता नहीं है।",
  "SHAP describes this model's behavior; it does not establish agricultural causation.": "SHAP मॉडल के व्यवहार को बताता है; यह कृषि कारण सिद्ध नहीं करता।",
  "This is model-based decision support, not proof that the crop will succeed.": "यह मॉडल-आधारित निर्णय सहायता है, फसल की सफलता का प्रमाण नहीं।",
  "Image-model decision support only; seek local agricultural advice before treatment.": "केवल तस्वीर-मॉडल निर्णय सहायता; उपचार से पहले स्थानीय कृषि सलाह लें।",
  "Low": "कम", "Medium": "मध्यम", "High": "उच्च", "low": "कम", "moderate": "मध्यम", "high": "उच्च",
  "top model recommendation": "मॉडल की शीर्ष सिफारिश", "top five model alternative": "मॉडल के शीर्ष पाँच विकल्पों में",
  "not in top five model recommendations": "मॉडल की शीर्ष पाँच सिफारिशों में नहीं",
  "Nitrogen": "नाइट्रोजन", "Phosphorus": "फॉस्फोरस", "Potassium": "पोटैशियम", "Acidity or alkalinity from your soil test": "मिट्टी परीक्षण से अम्लता या क्षारीयता",
  "Value from your soil test": "मिट्टी परीक्षण का मान", "Soil nitrogen": "मिट्टी का नाइट्रोजन", "Soil phosphorus": "मिट्टी का फॉस्फोरस",
  "Soil potassium": "मिट्टी का पोटैशियम", "Soil pH": "मिट्टी का pH", "Rainfall relative to temperature": "तापमान के सापेक्ष वर्षा",
  "Combined humidity and rainfall": "संयुक्त आर्द्रता और वर्षा", "Combined elevation and temperature": "संयुक्त ऊँचाई और तापमान",
  "Farm elevation": "खेत की ऊँचाई", "Recent rainfall": "हाल की वर्षा", "Total soil nutrients": "कुल मिट्टी पोषक तत्व",
  "N-P-K balance": "N-P-K संतुलन", "Atmospheric dryness": "वायुमंडलीय शुष्कता", "NPK total": "कुल NPK",
  "rice": "धान", "maize": "मक्का", "chickpea": "चना", "kidneybeans": "राजमा", "pigeonpeas": "अरहर",
  "mothbeans": "मोठ", "mungbean": "मूंग", "blackgram": "उड़द", "lentil": "मसूर", "pomegranate": "अनार",
  "banana": "केला", "mango": "आम", "grapes": "अंगूर", "watermelon": "तरबूज", "muskmelon": "खरबूजा",
  "apple": "सेब", "orange": "संतरा", "papaya": "पपीता", "coconut": "नारियल", "cotton": "कपास",
  "jute": "जूट", "coffee": "कॉफी", "chilli": "मिर्च", "groundnut": "मूंगफली", "potato": "आलू",
  "soybean": "सोयाबीन", "sugarcane": "गन्ना", "tomato": "टमाटर", "wheat": "गेहूँ",
  "Chilli Healthy": "स्वस्थ मिर्च", "Chilli Nutrition Deficiency": "मिर्च में पोषण की कमी", "Chilli White Spot": "मिर्च सफेद धब्बा",
  "Cotton Bacterial Blight": "कपास बैक्टीरियल ब्लाइट", "Cotton Curl Virus": "कपास कर्ल वायरस", "Cotton Healthy": "स्वस्थ कपास",
  "Groundnut Healthy": "स्वस्थ मूंगफली", "Groundnut Late Leaf Spot": "मूंगफली लेट लीफ स्पॉट", "Groundnut Nutrition Deficiency": "मूंगफली में पोषण की कमी",
  "Maize Healthy": "स्वस्थ मक्का", "Maize Leaf Spot": "मक्का पत्ती धब्बा", "Maize Streak Virus": "मक्का स्ट्रीक वायरस",
  "Potato Early Blight": "आलू अर्ली ब्लाइट", "Potato Healthy": "स्वस्थ आलू", "Potato Late Blight": "आलू लेट ब्लाइट",
  "Rice Brown Spot": "धान भूरा धब्बा", "Rice Healthy": "स्वस्थ धान", "Rice Leaf Blast": "धान लीफ ब्लास्ट",
  "Soybean Caterpillar": "सोयाबीन इल्ली क्षति", "Soybean Diabrotica Speciosa": "सोयाबीन डायब्रोटिका स्पेसियोसा क्षति", "Soybean Healthy": "स्वस्थ सोयाबीन",
  "Sugarcane Brown Spot": "गन्ना भूरा धब्बा", "Sugarcane Grassy Shoot": "गन्ना ग्रासी शूट", "Sugarcane Healthy": "स्वस्थ गन्ना",
  "Tomato Healthy": "स्वस्थ टमाटर", "Tomato Leaf Blight": "टमाटर लीफ ब्लाइट", "Tomato Septoria Leaf Spot": "टमाटर सेप्टोरिया लीफ स्पॉट",
  "Wheat Brown Rust": "गेहूँ भूरा रतुआ", "Wheat Healthy": "स्वस्थ गेहूँ", "Wheat Yellow Rust": "गेहूँ पीला रतुआ",
  "Continue regular crop care and monitor the plant regularly.": "फसल की नियमित देखभाल जारी रखें और पौधे की नियमित निगरानी करें।",
  "Continue regular crop care and monitoring.": "फसल की नियमित देखभाल और निगरानी जारी रखें।",
  "Continue regular crop care and monitor the crop regularly.": "फसल की नियमित देखभाल जारी रखें और नियमित निगरानी करें।",
  "Continue regular crop care and monitor the crop.": "फसल की नियमित देखभाल और निगरानी जारी रखें।",
  "Check soil fertility and crop nutrition, and consider getting local agricultural advice.": "मिट्टी की उर्वरता और फसल पोषण जाँचें तथा स्थानीय कृषि सलाह लेने पर विचार करें।",
  "Check soil fertility and crop nutrition, and consider local agricultural advice.": "मिट्टी की उर्वरता और फसल पोषण जाँचें तथा स्थानीय कृषि सलाह लें।",
  "Monitor affected leaves and follow recommended local disease-management practices.": "प्रभावित पत्तियों की निगरानी करें और सुझाई गई स्थानीय रोग-प्रबंधन विधियाँ अपनाएँ।",
  "Monitor disease spread and follow recommended local disease-management practices.": "रोग के फैलाव की निगरानी करें और सुझाई गई स्थानीय रोग-प्रबंधन विधियाँ अपनाएँ।",
  "Monitor the crop closely and follow recommended local disease-management practices.": "फसल की सावधानी से निगरानी करें और सुझाई गई स्थानीय रोग-प्रबंधन विधियाँ अपनाएँ।",
  "Monitor affected leaves and follow recommended local crop-management guidance.": "प्रभावित पत्तियों की निगरानी करें और स्थानीय फसल-प्रबंधन सलाह अपनाएँ।",
  "Monitor the crop closely and seek local agricultural guidance for virus and vector management.": "फसल की सावधानी से निगरानी करें और वायरस व वाहक प्रबंधन के लिए स्थानीय कृषि सलाह लें।",
  "Remove or manage severely affected plant material where appropriate and follow local disease-management guidance.": "जहाँ उचित हो, गंभीर रूप से प्रभावित पौध सामग्री हटाएँ या प्रबंधित करें और स्थानीय रोग-प्रबंधन सलाह अपनाएँ।",
  "Inspect the crop for caterpillars and follow local integrated pest-management guidance.": "फसल में इल्लियों की जाँच करें और स्थानीय एकीकृत कीट-प्रबंधन सलाह अपनाएँ।",
  "Inspect the crop for beetles and follow local integrated pest-management guidance.": "फसल में भृंगों की जाँच करें और स्थानीय एकीकृत कीट-प्रबंधन सलाह अपनाएँ।",
  "Seek local agricultural guidance for crop and disease-management decisions.": "फसल और रोग-प्रबंधन निर्णयों के लिए स्थानीय कृषि सलाह लें।",
  "Mon": "सोम", "Tue": "मंगल", "Wed": "बुध", "Thu": "गुरु", "Fri": "शुक्र", "Sat": "शनि", "Sun": "रवि",
  "January": "जनवरी", "February": "फ़रवरी", "March": "मार्च", "April": "अप्रैल", "May": "मई", "June": "जून",
  "July": "जुलाई", "August": "अगस्त", "September": "सितंबर", "October": "अक्टूबर", "November": "नवंबर", "December": "दिसंबर",
};

const originalText = new WeakMap<Text, string>();
const originalAttributes = new WeakMap<Element, Map<string, string>>();
let originalTitle = "";

export function translateHindi(value: string): string {
  const exact = hi[value];
  if (exact) return exact;
  const namedRole = value.match(/^(.+), (Mentor|Member [1-4])$/);
  if (namedRole) return `${namedRole[1]}, ${translateHindi(namedRole[2])}`;
  const healthyLeaf = value.match(/^Your (.+) leaf appears healthy\.$/);
  if (healthyLeaf) return `आपकी ${translateHindi(healthyLeaf[1].toLowerCase())} की पत्ती स्वस्थ दिखाई देती है।`;
  const healthy = value.match(/^(.+) appears healthy$/i);
  if (healthy) return `${translateHindi(healthy[1].toLowerCase())} स्वस्थ दिखाई देती है`;
  const factor = value.match(/^Your (.+) (supported|reduced) the model's preference for (.+)\.$/);
  if (factor) return `आपके ${translateHindi(factor[1])} ने ${translateHindi(factor[3].toLowerCase())} के लिए मॉडल की पसंद को ${factor[2] === "supported" ? "समर्थन दिया" : "कम किया"}।`;
  const symptoms = value.match(/^(.+) symptoms detected\.$/);
  if (symptoms) return `${translateHindi(symptoms[1])} के लक्षण पाए गए।`;
  const detected = value.match(/^(.+) detected\.$/);
  if (detected) return `${translateHindi(detected[1])} पाया गया।`;
  const deficiency = value.match(/^Possible nutrition deficiency detected in the (.+) leaf\.$/);
  if (deficiency) return `${translateHindi(deficiency[1].toLowerCase())} की पत्ती में संभावित पोषण की कमी पाई गई।`;
  const boundary = value.match(/^(\d+) boundary points$/);
  if (boundary) return `${boundary[1]} सीमा बिंदु`;
  const colon = value.match(/^([^:]+): (.+)$/);
  if (colon) return `${translateHindi(colon[1])}: ${translateHindi(colon[2])}`;
  return value.replace(/January|February|March|April|May|June|July|August|September|October|November|December/g, (month) => hi[month]);
}

function blocked(node: Node): boolean {
  return node.parentElement?.closest("[data-no-translate]") != null;
}

function applyTo(root: Node, language: Language) {
  const texts: Text[] = [];
  if (root.nodeType === Node.TEXT_NODE) texts.push(root as Text);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const node of texts) {
    if (blocked(node) || !node.nodeValue?.trim()) continue;
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    const source = originalText.get(node) ?? node.nodeValue;
    const trimmed = source.trim();
    const translated = language === "hi" ? translateHindi(trimmed) : trimmed;
    const next = source.replace(trimmed, translated);
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  const elements: Element[] = root.nodeType === Node.ELEMENT_NODE ? [root as Element] : [];
  if ("querySelectorAll" in root) elements.push(...Array.from((root as Element).querySelectorAll("*")));
  for (const element of elements) {
    if (element.closest("[data-no-translate]")) continue;
    for (const attribute of ["aria-label", "alt", "placeholder", "title"]) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      let saved = originalAttributes.get(element);
      if (!saved) { saved = new Map(); originalAttributes.set(element, saved); }
      if (!saved.has(attribute)) saved.set(attribute, value);
      const source = saved.get(attribute) ?? value;
      element.setAttribute(attribute, language === "hi" ? translateHindi(source) : source);
    }
  }
}

export function usePageLanguage(language: Language) {
  useEffect(() => {
    if (!originalTitle) originalTitle = document.title;
    document.documentElement.lang = language;
    document.title = language === "hi" ? translateHindi(originalTitle) : originalTitle;
    applyTo(document.body, language);
    if (language === "en") return;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") applyTo(mutation.target, language);
        for (const node of mutation.addedNodes) applyTo(node, language);
      }
    });
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [language]);
}
