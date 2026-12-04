# Smart Crop Doctor farmer data

Initial account, farm and crop-scan records for Smart Crop Doctor.

```json
{
  "accounts": [
    {
      "id": "farmer-chilli",
      "name": "Ramesh Kumar",
      "phone": "9876543210",
      "location": "Kallur, Khammam, Telangana",
      "farmIds": ["farm-chilli", "farm-ramesh-paddy"]
    },
    {
      "id": "farmer-paddy",
      "name": "Srinivas Rao",
      "phone": "9876543211",
      "location": "Kallur, Khammam, Telangana",
      "farmIds": ["farm-paddy"]
    }
  ],
  "farms": [
    {
      "id": "farm-chilli",
      "ownerId": "farmer-chilli",
      "name": "Chilli Farm",
      "crop": "Chilli",
      "areaAcres": 2.5,
      "location": "Kallur, Khammam, Telangana",
      "reportId": "report-chilli"
    },
    {
      "id": "farm-paddy",
      "ownerId": "farmer-paddy",
      "name": "Paddy Farm",
      "crop": "Paddy",
      "areaAcres": 3,
      "location": "Kallur, Khammam, Telangana",
      "reportId": "report-paddy"
    },
    {
      "id": "farm-ramesh-paddy",
      "ownerId": "farmer-chilli",
      "name": "Paddy Farm",
      "crop": "Paddy",
      "areaAcres": 2,
      "location": "Kallur, Khammam, Telangana"
    }
  ],
  "reports": [
    {
      "id": "report-chilli",
      "farmId": "farm-chilli",
      "scanDate": "2026-12-02",
      "scanTypes": ["Crop Health Scan"],
      "visualizationImage": "/content/smart-crop-doctor/chilli-field-index-map.png",
      "visualizationWidth": 894,
      "visualizationHeight": 618,
      "healthScore": 72,
      "healthScoreLabel": "Health score",
      "healthScoreUnit": "%",
      "areaEstimateOnly": true,
      "healthLabel": "Needs attention",
      "headline": "Most of the mapped area appears greener, with a broad lower-vigour zone along the left and lower part of the image.",
      "breakdown": [
        { "label": "Higher relative vigour", "percent": 72, "acres": 1.8 },
        { "label": "Intermediate relative vigour", "percent": 18, "acres": 0.45 },
        { "label": "Lower relative vigour", "percent": 10, "acres": 0.25 }
      ],
      "findings": [
        {
          "id": "chilli-low-vigour-zone",
          "title": "Lower relative vigour zone visible",
          "severity": "Keep watching",
          "where": "Left and lower part of the image",
          "areaAcres": 0.25,
          "meaning": "Orange and red colours mark a lower relative vegetation-index zone than the surrounding green area. This image alone does not identify the cause.",
          "confirm": "Visit the corresponding area in the field and compare plants with nearby greener rows.",
          "action": "Use the zone to guide a field check. Do not select a treatment from the image alone.",
          "risk": "The colour contrast may reflect crop, soil, water, lighting, or processing differences; field conditions are unconfirmed.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-check-leaf-curl",
          "title": "Check for leaf curling",
          "severity": "Keep watching",
          "where": "Field check required",
          "areaAcres": 0,
          "meaning": "Leaf curl has not been confirmed. The map does not show leaf symptoms; this is a prompt for an in-person check, not a diagnosis.",
          "confirm": "Inspect leaves across the field for curling or puckering and compare with nearby unaffected plants.",
          "action": "If symptoms are present, note where they occur and seek local agriculture advice before considering treatment.",
          "risk": "Treating without confirming symptoms may lead to unnecessary crop treatment.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-check-pests",
          "title": "Inspect for pest signs",
          "severity": "Keep watching",
          "where": "Field check required",
          "areaAcres": 0,
          "meaning": "Thrips or mite activity has not been confirmed by the supplied image. Check plants directly if there is concern.",
          "confirm": "Inspect leaves, including their undersides, for visible insects or feeding damage.",
          "action": "Record any signs found and ask a local agriculture adviser to identify them before using a control.",
          "risk": "The image alone cannot identify insects or establish that pest damage is present.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-check-water-stress",
          "title": "Check for wilting or excess water",
          "severity": "Keep watching",
          "where": "Field check required",
          "areaAcres": 0,
          "meaning": "Wilting or waterlogging has not been confirmed. The colour pattern alone cannot establish soil moisture or drainage conditions.",
          "confirm": "Look for wilting plants and check soil moisture and drainage at the plants concerned.",
          "action": "Base any irrigation or drainage change on field conditions, not the image alone.",
          "risk": "Changing water management without checking conditions may worsen crop stress.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-check-plant-gaps",
          "title": "Walk the rows for plant gaps",
          "severity": "Information only",
          "where": "Field check required",
          "areaAcres": 0,
          "meaning": "Missing plants have not been confirmed or counted from the supplied image.",
          "confirm": "Walk representative rows and check whether plants are actually absent.",
          "action": "Record any confirmed gaps for farm planning; no immediate action is inferred from the image.",
          "risk": "Visual colour differences do not by themselves establish missing plants.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-check-nutrition",
          "title": "Check crop nutrition if symptoms are present",
          "severity": "Information only",
          "where": "Field check required",
          "areaAcres": 0,
          "meaning": "Nutrient status has not been established by the supplied image or the listed index values.",
          "confirm": "Compare plant and leaf symptoms across the field and seek local agronomy advice if concerns remain.",
          "action": "Do not change fertiliser use based on this image alone.",
          "risk": "A colour pattern cannot identify a specific nutrient deficiency.",
          "sprayRelevant": false
        }
      ],
      "metrics": [
        {
          "name": "NDVI",
          "plain": "Relative vegetation pattern represented by the map colours.",
          "value": "0.76",
          "normal": "No comparison range supplied",
          "meaning": "Value provided for this report; it is not independently calculated from the rendered image."
        },
        {
          "name": "NDRE",
          "plain": "A reading related to leaf chlorophyll that can change before yellowing is easy to see.",
          "value": "0.38",
          "normal": "No comparison range supplied",
          "meaning": "Value provided for this report; it is not independently calculated from the rendered image."
        },
        {
          "name": "GNDVI",
          "plain": "A green-light reading that helps compare leaf chlorophyll in dense crops.",
          "value": "0.65",
          "normal": "No comparison range supplied",
          "meaning": "Value provided for this report; it is not independently calculated from the rendered image."
        },
        {
          "name": "Canopy cover",
          "plain": "The share of ground covered by crop leaves.",
          "value": "~70%",
          "normal": "No comparison range supplied",
          "meaning": "Approximate value provided for this report; it is not independently measured from the rendered image."
        },
        {
          "name": "Plant count",
          "plain": "An estimate of plants visible in the crop.",
          "value": "~30,000 plants",
          "normal": "No comparison range supplied",
          "meaning": "Approximate value provided for this report; it is not independently counted from the rendered image."
        },
        {
          "name": "Visible colour zones",
          "plain": "Approximate share of the outlined image area by relative colour class.",
          "value": "Higher ~72% · Mid ~18% · Lower ~10%",
          "normal": "Visual estimate only",
          "meaning": "The shares are approximate visual classes from this rendered image, not measured acres or calibrated index thresholds."
        }
      ],
      "stageAdvice": "Use the lower-colour zone to guide a field visit. Compare the plants there with nearby greener areas before deciding whether any action is needed.",
      "nextScanDate": "2026-12-14",
      "scanDetails": {
        "time": "11:20 AM",
        "drone": "P10 pro",
        "sensor": "Multispectral camera",
        "height": "40 m",
        "resolution": "2 cm per pixel",
        "images": 186,
        "pilot": "Anil Kumar"
      },
      "disclaimer": "This report is a visual interpretation of the supplied index image. Zone shares are approximate; numeric index values, crop symptoms, and their causes cannot be confirmed from this image alone."
    },
    {
      "id": "report-paddy",
      "farmId": "farm-paddy",
      "scanDate": "2026-12-04",
      "scanTypes": ["Crop Health Scan"],
      "visualizationImage": "/content/smart-crop-doctor/srinivas-paddy-field-index-map.jpg",
      "visualizationWidth": 922,
      "visualizationHeight": 768,
      "healthScore": 68,
      "healthScoreLabel": "Health score",
      "healthScoreUnit": "%",
      "areaEstimateOnly": true,
      "healthLabel": "Needs attention",
      "headline": "Greener colours cover much of the middle and left of the map, while warmer colours appear more often toward the right and lower margins.",
      "breakdown": [
        { "label": "Higher relative vigour", "percent": 66, "acres": 1.98 },
        { "label": "Intermediate relative vigour", "percent": 11, "acres": 0.33 },
        { "label": "Lower relative vigour", "percent": 23, "acres": 0.69 }
      ],
      "findings": [
        {
          "id": "paddy-low-vigour-zone",
          "title": "Lower relative vigour colours visible",
          "severity": "Keep watching",
          "where": "Right and lower parts of the image",
          "areaAcres": 0.69,
          "meaning": "Orange and red colours mark a lower relative vegetation-index zone than the greener areas. This visual pattern does not establish a crop problem or its cause.",
          "confirm": "Compare plants in the corresponding parts of the field with plants in greener areas.",
          "action": "Use the map to guide a field visit. Do not select a treatment from the image alone.",
          "risk": "Colour variation may relate to crop, soil, water, lighting, or image processing; field conditions are unconfirmed.",
          "sprayRelevant": false
        }
      ],
      "metrics": [
        {
          "name": "NDVI",
          "plain": "A vegetation index commonly used to compare relative vegetation patterns.",
          "value": "Not provided",
          "normal": "Numeric value not available",
          "meaning": "The supplied rendered map has no calibrated numeric legend or per-pixel values."
        },
        {
          "name": "NDRE",
          "plain": "A reading related to leaf chlorophyll that can change before yellowing is easy to see.",
          "value": "Not provided",
          "normal": "Numeric value not available",
          "meaning": "An NDRE layer or source-band measurements were not supplied."
        },
        {
          "name": "GNDVI",
          "plain": "A green-light reading that helps compare leaf chlorophyll in dense crops.",
          "value": "Not provided",
          "normal": "Numeric value not available",
          "meaning": "A GNDVI layer or source-band measurements were not supplied."
        },
        {
          "name": "Canopy cover",
          "plain": "The share of ground covered by crop leaves.",
          "value": "Not measured",
          "normal": "Requires vegetation/background classification",
          "meaning": "The rendered index map alone is not enough to calculate canopy cover."
        },
        {
          "name": "Hill count",
          "plain": "An estimate of rice planting groups visible in the crop.",
          "value": "Not measured",
          "normal": "Requires source imagery and crop-specific analysis",
          "meaning": "Rice hills or missing plants cannot be counted from this rendered map."
        },
        {
          "name": "Visible colour zones",
          "plain": "Approximate share of the outlined image area by relative colour class.",
          "value": "Higher ~66% · Mid ~11% · Lower ~23%",
          "normal": "Visual estimate only",
          "meaning": "These approximate image-area colour classes are not calibrated index thresholds or measured crop-health areas."
        }
      ],
      "stageAdvice": "Visit the warmer-colour areas and compare crop conditions with nearby greener areas. Check water, plants, and soil directly before deciding whether any action is needed.",
      "nextScanDate": "2026-12-18",
      "scanDetails": {
        "time": "11:05 AM",
        "drone": "P10 pro",
        "sensor": "Multispectral camera",
        "height": "40 m",
        "resolution": "2 cm per pixel",
        "images": 214,
        "pilot": "Anil Kumar"
      },
      "disclaimer": "This report is a visual interpretation of the supplied index image. Zone shares are approximate; numeric index values, crop symptoms, and their causes cannot be confirmed from this image alone."
    }
  ],
  "bookings": [
    {
      "id": "SCD-2418",
      "farmId": "farm-chilli",
      "service": "survey",
      "status": "report_ready",
      "date": "2026-12-02",
      "slot": "Morning · 9–12",
      "scanTypes": ["Crop Health Scan", "Pest & Disease Scan"],
      "purpose": "",
      "areaAcres": 2.5,
      "price": 1250,
      "product": "",
      "note": "",
      "pilot": "Anil Kumar",
      "timeline": [
        { "status": "booked", "at": "2026-12-01 09:00" },
        { "status": "confirmed", "at": "2026-12-01 11:15" },
        { "status": "pilot_on_way", "at": "2026-12-02 08:30" },
        { "status": "in_progress", "at": "2026-12-02 10:00" },
        { "status": "processing", "at": "2026-12-02 12:10" },
        { "status": "report_ready", "at": "2026-12-02 15:20" }
      ]
    },
    {
      "id": "SCD-2394",
      "farmId": "farm-paddy",
      "service": "survey",
      "status": "report_ready",
      "date": "2026-12-01",
      "slot": "Midday · 12–2",
      "scanTypes": ["Crop Health Scan", "Nutrient Scan"],
      "purpose": "",
      "areaAcres": 3,
      "price": 1500,
      "product": "",
      "note": "",
      "pilot": "Anil Kumar",
      "timeline": [
        { "status": "booked", "at": "2026-11-30 09:00" },
        { "status": "confirmed", "at": "2026-11-30 11:15" },
        { "status": "pilot_on_way", "at": "2026-12-01 10:30" },
        { "status": "in_progress", "at": "2026-12-01 12:05" },
        { "status": "processing", "at": "2026-12-01 14:15" },
        { "status": "report_ready", "at": "2026-12-01 16:20" }
      ]
    },
    {
      "id": "SCD-2426",
      "farmId": "farm-chilli",
      "service": "survey",
      "status": "booked",
      "date": "2026-12-08",
      "slot": "Morning · 9–12",
      "scanTypes": ["Crop Health Scan"],
      "purpose": "",
      "areaAcres": 2.5,
      "price": 1250,
      "product": "",
      "note": "Compare the lower-vigour zone with nearby greener rows.",
      "pilot": "",
      "timeline": [{ "status": "booked", "at": "2026-12-04 10:00" }]
    },
    {
      "id": "SCD-2431",
      "farmId": "farm-paddy",
      "service": "spray",
      "status": "confirmed",
      "date": "2026-12-09",
      "slot": "Morning · 9–12",
      "scanTypes": [],
      "purpose": "Fertiliser (liquid)",
      "areaAcres": 0.6,
      "price": 450,
      "product": "Agronomist to recommend",
      "note": "West-side nitrogen zone from the report",
      "pilot": "Anil Kumar",
      "timeline": [
        { "status": "booked", "at": "2026-12-03 14:00" },
        { "status": "confirmed", "at": "2026-12-03 16:30" }
      ]
    },
    {
      "id": "SCD-2432",
      "farmId": "farm-ramesh-paddy",
      "service": "spray",
      "status": "confirmed",
      "date": "2026-12-10",
      "slot": "Morning · 9–12",
      "scanTypes": [],
      "purpose": "Crop protection",
      "areaAcres": 2,
      "price": 1500,
      "product": "Agronomist to recommend",
      "note": "",
      "pilot": "Anil Kumar",
      "timeline": [
        { "status": "booked", "at": "2026-12-04 10:00" },
        { "status": "confirmed", "at": "2026-12-04 11:00" }
      ]
    }
  ],
  "alerts": [
    {
      "id": "alert-chilli-leaf",
      "farmId": "farm-chilli",
      "title": "Lower-vigour zone visible",
      "body": "A lower-colour zone appears along the left and lower part of the map; check it in the field.",
      "action": "report",
      "findingId": "chilli-low-vigour-zone",
      "active": true
    },
    {
      "id": "alert-chilli-wet",
      "farmId": "farm-chilli",
      "title": "Field check suggested",
      "body": "Compare the lower-vigour zone with nearby greener rows. The image does not show the cause.",
      "action": "report",
      "findingId": "chilli-low-vigour-zone",
      "active": true
    },
    {
      "id": "alert-paddy-nitrogen",
      "farmId": "farm-paddy",
      "title": "Check the warmer-colour map zones",
      "body": "Compare plants in the right and lower image areas with nearby greener parts of the field.",
      "action": "report",
      "findingId": "paddy-low-vigour-zone",
      "active": true
    },
    {
      "id": "alert-paddy-weather",
      "farmId": "farm-paddy",
      "title": "Wind may affect tomorrow's spray",
      "body": "Conditions can change. Spray plans are confirmed by the field team.",
      "action": "booking",
      "bookingId": "SCD-2431",
      "active": true
    },
    {
      "id": "alert-chilli-survey",
      "farmId": "farm-chilli",
      "title": "Your next survey is coming up",
      "body": "Your East Plot crop scan is booked for 8 December.",
      "action": "booking",
      "bookingId": "SCD-2426",
      "active": true
    },
    {
      "id": "alert-paddy-water",
      "farmId": "farm-paddy",
      "title": "Field check suggested",
      "body": "The map shows colour variation but does not establish water or crop conditions.",
      "action": "report",
      "findingId": "paddy-low-vigour-zone",
      "active": true
    }
  ],
  "notifications": [
    {
      "id": "notice-1",
      "farmId": "farm-chilli",
      "title": "Your chilli scan report is ready",
      "body": "A visual crop-health map is ready. Its colour zones are approximate and do not confirm a crop issue.",
      "bookingId": "SCD-2418",
      "read": false,
      "date": "2026-12-02"
    },
    {
      "id": "notice-2",
      "farmId": "farm-paddy",
      "title": "Your paddy scan report is ready",
      "body": "Your visual crop-health map is ready. Colour zones are approximate and do not confirm a crop issue.",
      "bookingId": "SCD-2394",
      "read": false,
      "date": "2026-12-01"
    },
    {
      "id": "notice-3",
      "farmId": "farm-chilli",
      "title": "Survey booking received",
      "body": "Your next chilli survey is booked for 8 December.",
      "bookingId": "SCD-2426",
      "read": false,
      "date": "2026-12-04"
    },
    {
      "id": "notice-4",
      "farmId": "farm-paddy",
      "title": "Pilot assigned",
      "body": "A pilot has been assigned to your paddy spray.",
      "bookingId": "SCD-2431",
      "read": true,
      "date": "2026-12-03"
    },
    {
      "id": "notice-5",
      "farmId": "farm-chilli",
      "title": "Visual zone field check",
      "body": "Compare the lower-colour area with nearby greener rows. The image does not identify a cause.",
      "bookingId": "SCD-2418",
      "read": false,
      "date": "2026-12-04"
    },
    {
      "id": "notice-6",
      "farmId": "farm-paddy",
      "title": "Spray suitability update",
      "body": "Wind may be high tomorrow morning.",
      "bookingId": "SCD-2431",
      "read": true,
      "date": "2026-12-04"
    },
    {
      "id": "notice-7",
      "farmId": "farm-chilli",
      "title": "Follow-up scan suggested",
      "body": "A follow-up scan is suggested in about 10 days.",
      "bookingId": "SCD-2418",
      "read": true,
      "date": "2026-12-03"
    },
    {
      "id": "notice-8",
      "farmId": "farm-paddy",
      "title": "Booking confirmed",
      "body": "Your paddy spray is planned for 9 December.",
      "bookingId": "SCD-2431",
      "read": true,
      "date": "2026-12-03"
    },
    {
      "id": "notice-9",
      "farmId": "farm-chilli",
      "title": "Lower-vigour zone check reminder",
      "body": "Visit the area shown in orange/red and compare plants with nearby greener rows.",
      "bookingId": "SCD-2418",
      "read": true,
      "date": "2026-12-04"
    },
    {
      "id": "notice-10",
      "farmId": "farm-chilli",
      "title": "Your survey is coming up",
      "body": "The next East Plot scan is planned for 8 December.",
      "bookingId": "SCD-2426",
      "read": true,
      "date": "2026-12-04"
    },
    {
      "id": "notice-11",
      "farmId": "farm-paddy",
      "title": "Field map check suggested",
      "body": "Compare crop conditions in the warmer-colour zones with nearby greener areas.",
      "bookingId": "SCD-2394",
      "read": true,
      "date": "2026-12-04"
    },
    {
      "id": "notice-12",
      "farmId": "farm-paddy",
      "title": "Spray planned for tomorrow",
      "body": "The field team will confirm weather before the Canal Plot spray.",
      "bookingId": "SCD-2431",
      "read": false,
      "date": "2026-12-04"
    }
  ],
  "weather": [
    {
      "farmId": "farm-chilli",
      "temperatureC": 29,
      "condition": "Partly cloudy",
      "humidityPercent": 62,
      "windKph": 10,
      "rainChancePercent": 20,
      "lowC": 22,
      "highC": 31,
      "spraySuitable": true,
      "suitabilityReason": "No heavy rain or strong wind is expected today.",
      "forecast": [
        {
          "day": "Today",
          "condition": "Partly cloudy",
          "lowC": 22,
          "highC": 31,
          "rainChancePercent": 20
        },
        {
          "day": "Tomorrow",
          "condition": "Cloudy",
          "lowC": 23,
          "highC": 30,
          "rainChancePercent": 35
        },
        { "day": "Sat", "condition": "Sunny", "lowC": 22, "highC": 32, "rainChancePercent": 5 },
        {
          "day": "Sun",
          "condition": "Light showers",
          "lowC": 23,
          "highC": 29,
          "rainChancePercent": 55
        },
        {
          "day": "Mon",
          "condition": "Partly cloudy",
          "lowC": 22,
          "highC": 31,
          "rainChancePercent": 15
        }
      ]
    },
    {
      "farmId": "farm-paddy",
      "temperatureC": 28,
      "condition": "Cloudy",
      "humidityPercent": 71,
      "windKph": 17,
      "rainChancePercent": 45,
      "lowC": 23,
      "highC": 30,
      "spraySuitable": false,
      "suitabilityReason": "Wind is above the preferred limit and rain is possible.",
      "forecast": [
        { "day": "Today", "condition": "Cloudy", "lowC": 23, "highC": 30, "rainChancePercent": 45 },
        {
          "day": "Tomorrow",
          "condition": "Showers",
          "lowC": 23,
          "highC": 29,
          "rainChancePercent": 70
        },
        { "day": "Sat", "condition": "Cloudy", "lowC": 22, "highC": 30, "rainChancePercent": 30 },
        {
          "day": "Sun",
          "condition": "Partly cloudy",
          "lowC": 22,
          "highC": 31,
          "rainChancePercent": 15
        },
        { "day": "Mon", "condition": "Sunny", "lowC": 21, "highC": 31, "rainChancePercent": 5 }
      ]
    }
  ]
}
```
