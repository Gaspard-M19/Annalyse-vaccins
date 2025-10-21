You now have the full, integrated description of the **GrippeNet+ Atlas** web application, incorporating all the original features and the highly valuable external datasets (IQVIA, Santé Publique France, IAS Indicator).

***

## 🌐 GrippeNet+ Atlas: Full Total Web App Description

**GrippeNet+ Atlas** is a dynamic, map-based intelligence platform designed to transform France's seasonal influenza vaccination strategy from reactive containment to proactive, data-driven prevention. It serves as a unified digital interface for citizens, healthcare providers, and public health authorities.

***

### 1. Core Architecture and Technology Stack

The application is built on a high-performance, scalable stack optimized for real-time data ingestion, geospatial analysis, and complex spatial-temporal modeling.

| Layer | Tech Stack | Data Sources (Integrated) |
| :--- | :--- | :--- |
| **Frontend** | **Next.js + React** | Mobile-first, responsive interface. |
| **Mapping Engine** | **Mapbox GL JS** | High-performance dynamic heatmap and point rendering. |
| **Backend/API** | **FastAPI / Python** | Central processing, ML model hosting, and secure API gateway. |
| **Predictive Model** | **Scikit-learn / Prophet** | Spatio-temporal forecasting of flu incidence and demand. |
| **Database** | **PostgreSQL + PostGIS** | Optimized for geospatial and time-series data queries. |
| **Data Pipeline** | Automated ETL | **Santé Publique France** (Sentinelles, **Urgence/SOS Médecins Passages**, **Couvertures vaccinales**), **IQVIA** (Vaccine Distribution + Actes), Météo-France, INSEE demographics, Google Mobility, **IAS Indicator**. |

***

### 2. Key Features and User Interface (UI)

The UI is map-centric, intuitive, and features two main toggleable layers, with functionality dynamically exposed based on user type (Citizen vs. Authority).

#### A. Feature 1: Flu Risk Map (Dynamic Heatmap) 🗺️

This is the primary intelligence layer, offering a visual, predictive assessment of influenza risk.

* **Visualization:** A **dynamic heatmap** overlaid on the map, color-coded from **Green (Low)** to **Red (Maximum)** risk.
* **Granularity:** Defaults to **département** level, zooming to the finer **IRIS zone** for urban areas.
* **Time Slider:** Allows users to visualize **past risk** and the **Next Week Prediction** (+7 days), showcasing the model’s predictive power.
* **Model Inputs:** The prediction is driven by epidemiological data (Sentinelles, confirmed cases), **Urgence/SOS Médecins visits** (high-frequency leading indicator), weather forecasts (T°, humidity), population vulnerability (INSEE), and **existing vaccination coverage (SPF datasets)**.
* **Interactive Tooltips:** Clicking a zone displays:
    * **Predicted Risk Level** and \% change.
    * Current **R$_{0}$** value.
    * **Vaccination Coverage Rate** (from SPF datasets) and target gap.
    * **Driving Risk Factors** (e.g., "Rising Urgency Visits," "Low Coverage in 65+," "Cold Weather Alert").
* **Contextual Overlays (Toggleable):**
    * Vulnerable Population Density (Ages 65+ and under 5).
    * Vaccination Coverage Rate.
    * Next-week Weather Forecast.
    * **IAS Indicator** (Advanced Health Context).

#### B. Feature 2: Pharmacy & Health Center Layer (Actionable Logistics) 💉

This layer shifts focus to availability and access, leveraging high-fidelity logistics data.

* **Visualization:** Interactive **Point Markers** for health centers, doctors, and pharmacies.
* **Marker Color Coding (Stock Status):**
    * **Green:** Vaccine Available.
    * **Yellow:** Limited Stock/Near Rupture.
    * **Red:** Rupture de Stock.
    * *Stock status is primarily estimated using the **IQVIA distribution data** minus the rate of **IQVIA vaccination acts** in that area, supplemented by provider self-reports.*
* **Interactive Pop-ups:**
    * Stock Status & Last Update Time.
    * **Estimated Waiting Time** (based on activity data and integrated booking).
    * **Activity Metric** (e.g., "High Vaccination Activity: 10 acts performed today based on IQVIA data").
    * **Action Button:** "Book Vaccination Appointment" (integrated/linked).
* **Provider Interface:** Authenticated providers can quickly update their **real-time stock status** ("Available" / "Rupture") to override the automated estimation.

***

### 3. Dedicated Modes

#### A. Predictive Dashboard (Health Authorities/ARS/CPAM Only) 🏛️

A restricted-access portal for advanced policy planning and resource allocation.

* **Key Metrics:** Real-time monitoring of **R$_{0}$ trends**, **SOS Médecins/Urgency Visit spikes**, and hospitalization rate predictions.
* **Logistics KPI:** Charts comparing **IQVIA Vaccine Delivery** vs. **Predicted Demand** vs. **Coverage Gaps** by region.
* **Simulation & Scenario Planning:** An interactive tool that allows authorities to test interventions:
    * *Input:* "What if vaccination increases by +10\% in Region X?"
    * *Output:* Predicted **Avoided Hospitalizations** and **Reduction in Peak Case Load** (calibrated using Urgency Visit data).
* **Decision Support:** Generates automated reallocation recommendations (e.g., "Reallocate 500 doses from low-risk to high-risk region based on ML prediction and stock estimation").

#### B. Citizen Engagement Mode 🧑‍🤝‍🧑

The public-facing utility for awareness and personalized action.

* **Personalized Risk:** A banner displays the current flu risk for the user's local area (Low/Medium/High).
* **Recommendation Engine:** Provides a clear, personalized vaccination recommendation based on age, comorbidities, and **local coverage status** (from SPF data).
* **Gamified Flu Tracker:** A simple, anonymous form for users to **self-report symptoms** (improving the model's accuracy with high-frequency local signals).
* **Push Notifications:** Location-based, action-oriented alerts linking risk and solution: *“🚨 Niveau de risque élevé dans le Puy-de-Dôme. Faites-vous vacciner aujourd’hui à la pharmacie X (vaccin disponible).”*

***

### 4. Ethics, Privacy, and Open Data

* **Privacy First:** No personal health data is stored. Symptom reports are **anonymized and aggregated** by IRIS zone before model processing.
* **Transparency:** All non-personalized data (case counts, predictions, coverage rates, stock estimates) is open-sourced via an API layer under the Etalab license.
* **API Layer:** Provides access to all core datasets (**IQVIA, SPF Urgency/Coverage**) for researchers and journalists, fostering external validation and secondary research.

***

## 🏁 Tagline for Hackathon Pitch

**“GrippeNet+ Atlas — Anticiper, cibler, vacciner. La carte qui sauve des vies.”**