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
      "scanTypes": ["Crop Health Scan", "Pest & Disease Scan"],
      "healthScore": 74,
      "healthLabel": "Needs attention",
      "headline": "Most of your chilli crop is healthy, but leaf curl has started in two small patches and should be dealt with this week.",
      "breakdown": [
        { "label": "Healthy", "percent": 72, "acres": 1.8 },
        { "label": "Needs a look", "percent": 20, "acres": 0.5 },
        { "label": "Stressed", "percent": 8, "acres": 0.2 }
      ],
      "findings": [
        {
          "id": "chilli-leaf-curl",
          "title": "Possible leaf curl virus",
          "severity": "Act now",
          "where": "North-east corner",
          "areaAcres": 0.2,
          "meaning": "Tight clusters of small, low-vigour plants are visible in this patch. This pattern can be associated with leaf curl spread by whiteflies.",
          "confirm": "Look for curled, puckered leaves and whiteflies under the leaves.",
          "action": "Check the patch this week. Remove confirmed infected plants and ask a local agriculture officer about early whitefly control.",
          "risk": "Leaf curl can spread quickly at flowering and may reduce fruit production if it is left unchecked.",
          "sprayRelevant": true
        },
        {
          "id": "chilli-thrips-mites",
          "title": "Possible thrips or mite stress",
          "severity": "Keep watching",
          "where": "Along the east edge",
          "areaAcres": 0.3,
          "meaning": "Chlorophyll is lower along one edge than in the rest of the field.",
          "confirm": "Check the undersides of leaves for upward curling or a bronze tinge.",
          "action": "Inspect a few plants at the edge and compare them with healthy plants inside the field.",
          "risk": "A small stressed area may grow if the cause is not identified.",
          "sprayRelevant": true
        },
        {
          "id": "chilli-wet-patch",
          "title": "Wilting in a wet patch",
          "severity": "Act now",
          "where": "South-west low spot",
          "areaAcres": 0.15,
          "meaning": "Smaller, paler plants appear where water may collect.",
          "confirm": "Check whether soil stays waterlogged and inspect the base of affected plants.",
          "action": "Improve drainage and avoid over-irrigating this area. Seek local advice if plants continue to wilt.",
          "risk": "Waterlogging can encourage root and collar rot.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-missing-plants",
          "title": "Some plants may be missing",
          "severity": "Information only",
          "where": "Across the field",
          "areaAcres": 0.1,
          "meaning": "About 4% of the crop appears to have gaps.",
          "confirm": "Walk the rows and check whether plants are actually absent.",
          "action": "At flowering, note these gaps for next season rather than filling them now.",
          "risk": "No immediate action is recommended at this crop stage.",
          "sprayRelevant": false
        },
        {
          "id": "chilli-nitrogen",
          "title": "Nitrogen status",
          "severity": "Information only",
          "where": "Whole field",
          "areaAcres": 2.5,
          "meaning": "The crop's chlorophyll reading is within the expected range for flowering.",
          "confirm": "Compare leaf colour across the field during your regular crop check.",
          "action": "No extra nitrogen is suggested from this reading alone.",
          "risk": "Applying extra nitrogen without checking can waste input.",
          "sprayRelevant": false
        }
      ],
      "metrics": [
        {
          "name": "NDVI",
          "plain": "How green and dense the crop is.",
          "value": "0.68",
          "normal": "0.62–0.78 at flowering",
          "meaning": "Most of the field has healthy green cover; the lower-value patches need a closer look."
        },
        {
          "name": "NDRE",
          "plain": "A reading related to leaf chlorophyll that can change before yellowing is easy to see.",
          "value": "0.31",
          "normal": "0.28–0.38 at flowering",
          "meaning": "The whole-field reading is in range, with a few local variations."
        },
        {
          "name": "GNDVI",
          "plain": "A green-light reading that helps compare leaf chlorophyll in dense crops.",
          "value": "0.57",
          "normal": "0.50–0.68 at flowering",
          "meaning": "The crop is generally within the expected range."
        },
        {
          "name": "Canopy cover",
          "plain": "The share of ground covered by crop leaves.",
          "value": "81%",
          "normal": "70–90% at flowering",
          "meaning": "Leaf cover is well established across most of the field."
        },
        {
          "name": "Plant count",
          "plain": "An estimate of plants visible in the crop.",
          "value": "About 4% gaps",
          "normal": "Fewer than 5% gaps",
          "meaning": "Walk the rows to confirm the estimated gaps."
        },
        {
          "name": "Crop zones",
          "plain": "Areas grouped by relative crop vigour.",
          "value": "High 72% · Medium 20% · Low 8%",
          "normal": "No fixed range",
          "meaning": "Use zones to guide field checks; they are not a chemical prescription."
        }
      ],
      "stageAdvice": "Over the next 2–3 weeks, watch for flower drop, fruit rot after rain, and whitefly build-up.",
      "nextScanDate": "2026-12-14",
      "scanDetails": {
        "time": "11:20 AM",
        "drone": "AgriScan X2",
        "sensor": "Multispectral camera",
        "height": "40 m",
        "resolution": "8 cm per pixel",
        "images": 186,
        "pilot": "Anil Kumar"
      },
      "disclaimer": "Findings are based on drone imagery and should be checked in the field. Consult a local agriculture officer before applying any crop treatment."
    },
    {
      "id": "report-paddy",
      "farmId": "farm-paddy",
      "scanDate": "2026-12-01",
      "scanTypes": ["Crop Health Scan", "Nutrient Scan"],
      "healthScore": 68,
      "healthLabel": "Needs attention",
      "headline": "Tillering is good across most of the field, but one area is short of nitrogen and there are early signs of possible leaf blight near the water inlet.",
      "breakdown": [
        { "label": "Healthy", "percent": 67, "acres": 2.01 },
        { "label": "Needs a look", "percent": 23, "acres": 0.69 },
        { "label": "Stressed", "percent": 10, "acres": 0.3 }
      ],
      "findings": [
        {
          "id": "paddy-nitrogen",
          "title": "Possible nitrogen shortage",
          "severity": "Act now",
          "where": "West half",
          "areaAcres": 0.6,
          "meaning": "The leaf-chlorophyll reading is lower here while the greenness reading is still close to normal.",
          "confirm": "Compare leaf colour in this zone with plants elsewhere in the field.",
          "action": "Ask a local agriculture officer whether a top-dressing is appropriate at tillering. Use field zones to guide a closer check, not as an automatic dose.",
          "risk": "If a shortage is confirmed and left unaddressed, tiller development may be affected.",
          "sprayRelevant": true
        },
        {
          "id": "paddy-blight",
          "title": "Possible bacterial leaf blight",
          "severity": "Act now",
          "where": "Near the water inlet",
          "areaAcres": 0.1,
          "meaning": "Small low-chlorophyll spots are clustered near the water inlet. Imagery alone cannot confirm disease.",
          "confirm": "Check leaf tips for yellowing and drying with wavy edges.",
          "action": "Avoid excess nitrogen in this spot and ask a local agriculture officer to inspect the crop.",
          "risk": "Some leaf diseases can spread through a field, especially when conditions favour them.",
          "sprayRelevant": false
        },
        {
          "id": "paddy-water",
          "title": "Uneven water level",
          "severity": "Keep watching",
          "where": "North-east side",
          "areaAcres": 0.4,
          "meaning": "Growth looks weaker on the higher side of the field, which may have less standing water.",
          "confirm": "Check standing water depth and compare crop growth on both sides.",
          "action": "Review water distribution and field levelling.",
          "risk": "Uneven water can lead to uneven crop growth.",
          "sprayRelevant": false
        },
        {
          "id": "paddy-missing-hills",
          "title": "Some hills may be missing",
          "severity": "Information only",
          "where": "Mostly near the bunds",
          "areaAcres": 0.09,
          "meaning": "About 3% of hills appear to have gaps.",
          "confirm": "Walk the bunds and verify the missing hills.",
          "action": "No immediate action is suggested from this estimate.",
          "risk": "The detected gaps are small and should be monitored during regular field checks.",
          "sprayRelevant": false
        },
        {
          "id": "paddy-planthopper",
          "title": "No clear planthopper patch detected",
          "severity": "Information only",
          "where": "Whole field",
          "areaAcres": 3,
          "meaning": "No circular patch of drying was visible in this scan.",
          "confirm": "Continue checking the base of plants during routine field visits.",
          "action": "No action is needed based on this scan.",
          "risk": "A scan cannot rule out pests that are not visible in imagery.",
          "sprayRelevant": false
        }
      ],
      "metrics": [
        {
          "name": "NDVI",
          "plain": "How green and dense the crop is.",
          "value": "0.72",
          "normal": "0.65–0.82 at active tillering",
          "meaning": "Greenness is good across much of the field, but does not rule out a nutrient issue."
        },
        {
          "name": "NDRE",
          "plain": "A reading related to leaf chlorophyll that can change before yellowing is easy to see.",
          "value": "0.24",
          "normal": "0.28–0.40 at active tillering",
          "meaning": "The lower reading in the west half is a reason to check leaf colour and nutrition."
        },
        {
          "name": "GNDVI",
          "plain": "A green-light reading that helps compare leaf chlorophyll in dense crops.",
          "value": "0.61",
          "normal": "0.54–0.72 at active tillering",
          "meaning": "The whole-field reading is within the expected range."
        },
        {
          "name": "Canopy cover",
          "plain": "The share of ground covered by crop leaves.",
          "value": "76%",
          "normal": "65–85% at active tillering",
          "meaning": "Most of the field has established leaf cover."
        },
        {
          "name": "Hill count",
          "plain": "An estimate of rice planting groups visible in the crop.",
          "value": "About 3% gaps",
          "normal": "Fewer than 5% gaps",
          "meaning": "Walk the bunds to confirm the estimated gaps."
        },
        {
          "name": "Fertiliser zones",
          "plain": "Areas grouped by relative crop vigour.",
          "value": "High 67% · Medium 23% · Low 10%",
          "normal": "No fixed range",
          "meaning": "Use zones to guide field checks; they are not a chemical prescription."
        }
      ],
      "stageAdvice": "At tillering, watch the timing of the next nutrient check, keep water distribution even, and inspect for early leaf disease and planthoppers.",
      "nextScanDate": "2026-12-20",
      "scanDetails": {
        "time": "11:05 AM",
        "drone": "AgriScan X2",
        "sensor": "Multispectral camera",
        "height": "40 m",
        "resolution": "8 cm per pixel",
        "images": 214,
        "pilot": "Anil Kumar"
      },
      "disclaimer": "Findings are based on drone imagery and should be checked in the field. Consult a local agriculture officer before applying any crop treatment."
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
      "note": "Check the east side for leaf curling.",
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
      "title": "Possible leaf curl — check this week",
      "body": "A small patch of about 0.2 acres needs a field check.",
      "action": "report",
      "findingId": "chilli-leaf-curl",
      "active": true
    },
    {
      "id": "alert-chilli-wet",
      "farmId": "farm-chilli",
      "title": "Wilting in a wet patch",
      "body": "Check drainage in the south-west low spot.",
      "action": "report",
      "findingId": "chilli-wet-patch",
      "active": true
    },
    {
      "id": "alert-paddy-nitrogen",
      "farmId": "farm-paddy",
      "title": "Check the west-side crop colour",
      "body": "A 0.6-acre zone may need a closer nutrition check.",
      "action": "report",
      "findingId": "paddy-nitrogen",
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
      "title": "Check water depth in the north-east",
      "body": "Growth looks uneven in a small area near the bund.",
      "action": "report",
      "findingId": "paddy-water",
      "active": true
    }
  ],
  "notifications": [
    {
      "id": "notice-1",
      "farmId": "farm-chilli",
      "title": "Your chilli scan report is ready",
      "body": "Your crop health and pest scan has been added.",
      "bookingId": "SCD-2418",
      "read": false,
      "date": "2026-12-02"
    },
    {
      "id": "notice-2",
      "farmId": "farm-paddy",
      "title": "Your paddy scan report is ready",
      "body": "Your crop health and nutrient scan has been added.",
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
      "title": "Crop check reminder",
      "body": "Check the leaf-curl patch this week.",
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
      "title": "Leaf curl field check reminder",
      "body": "Check the north-east patch and mark the finding as checked.",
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
      "title": "Water check suggested",
      "body": "Compare standing water near the north-east bund.",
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
