
import sqlite3
from pathlib import Path

import pandas as pd
import plotly.express as px
import streamlit as st


# =========================================================
# 1. PAGE CONFIGURATION
# =========================================================

st.set_page_config(
    page_title="Energy & Waste Trends | WattWise",
    page_icon="⚡",
    layout="wide"
)


# =========================================================
# 2. DATABASE CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "wattwise.db"

WASTE_TABLE = "waste_events"

ENERGY_CANDIDATES = [
    "energy_records",
    "energy_records_legacy"
]


# =========================================================
# 3. WATTWISE THEME
# =========================================================

st.markdown("""
<style>

/* Main background */

.stApp {
    background-color: #080f1d;
    color: #f1f7ff;
}

section[data-testid="stMain"] {
    background-color: #080f1d;
}

/* Sidebar */

section[data-testid="stSidebar"] {
    background: linear-gradient(
        180deg,
        #101f34,
        #0b1425
    );
    border-right: 1px solid #294766;
}

/* Main headings */

h1, h2, h3 {
    color: #ff9f43 !important;
    font-weight: 800 !important;
}

/* Normal text */

p, label, span {
    color: #dce8f7;
}

/* Metric cards */

div[data-testid="stMetric"] {
    background: #14253c;
    border: 1px solid #294766;
    padding: 18px;
    border-radius: 12px;
}

/* Metric labels */

div[data-testid="stMetricLabel"] {
    color: #ffbd69 !important;
}

/* Metric values */

div[data-testid="stMetricValue"] {
    color: #ffffff !important;
}

/* Input fields */

div[data-baseweb="select"] > div,
div[data-baseweb="input"] > div {
    background-color: #172a42;
    border-color: #294766;
}

/* Dataframes */

div[data-testid="stDataFrame"] {
    border: 1px solid #294766;
    border-radius: 10px;
}

/* Buttons */

.stDownloadButton button {
    background-color: #087cae;
    color: white;
    border-radius: 8px;
    border: none;
    font-weight: 700;
}

/* Tabs */

button[data-baseweb="tab"] {
    color: #dce8f7 !important;
}

</style>
""", unsafe_allow_html=True)


# =========================================================
# 4. SECTION HEADING FUNCTION
# =========================================================

def section_heading(title):

    st.markdown(
        f"""
        <div style="
            color:#ff9f43;
            font-size:22px;
            font-weight:800;
            margin-top:25px;
            margin-bottom:15px;
        ">
            {title}
        </div>
        """,
        unsafe_allow_html=True
    )


# =========================================================
# 5. DATABASE CONNECTION AND TABLE DISCOVERY
# =========================================================

def get_database_data():

    if not DB_PATH.exists():

        raise FileNotFoundError(
            f"Database not found at: {DB_PATH}"
        )

    conn = sqlite3.connect(DB_PATH)

    try:

        tables = pd.read_sql_query(
            """
            SELECT name
            FROM sqlite_master
            WHERE type='table'
            """,
            conn
        )["name"].tolist()

        table_details = {}

        for table in tables:

            columns = pd.read_sql_query(
                f'PRAGMA table_info("{table}")',
                conn
            )["name"].tolist()

            count = pd.read_sql_query(
                f'SELECT COUNT(*) AS total FROM "{table}"',
                conn
            )["total"].iloc[0]

            table_details[table] = {
                "columns": columns,
                "count": int(count)
            }

        # ---------------------------------------------
        # Find compatible energy tables
        # ---------------------------------------------

        required_energy = {
            "timestamp",
            "machine_id",
            "product_type",
            "energy_kwh",
            "units_produced"
        }

        compatible_tables = []

        for table in ENERGY_CANDIDATES:

            if table not in table_details:
                continue

            columns = set(
                table_details[table]["columns"]
            )

            if required_energy.issubset(columns):

                compatible_tables.append(table)

        if not compatible_tables:

            raise ValueError(
                "No compatible energy table found. "
                "Expected energy_records or "
                "energy_records_legacy with the required columns."
            )

        # Select the compatible table with the most records.
        # Prefer energy_records when counts are equal.

        energy_table = max(
            compatible_tables,
            key=lambda table: (
                table_details[table]["count"],
                table == "energy_records"
            )
        )

        # ---------------------------------------------
        # Check waste table
        # ---------------------------------------------

        if WASTE_TABLE not in table_details:

            raise ValueError(
                "waste_events table not found."
            )

        required_waste = {
            "timestamp",
            "machine_id",
            "product_type",
            "waste_kwh",
            "waste_cost"
        }

        waste_columns = set(
            table_details[WASTE_TABLE]["columns"]
        )

        missing = required_waste - waste_columns

        if missing:

            raise ValueError(
                f"Missing waste columns: {list(missing)}"
            )

        # ---------------------------------------------
        # Load records
        # ---------------------------------------------

        energy = pd.read_sql_query(
            f'SELECT * FROM "{energy_table}"',
            conn
        )

        waste = pd.read_sql_query(
            f'SELECT * FROM "{WASTE_TABLE}"',
            conn
        )

        return (
            energy,
            waste,
            energy_table,
            table_details
        )

    finally:

        conn.close()


# =========================================================
# 6. DATA CLEANING
# =========================================================

def clean_data(energy, waste):

    energy = energy.copy()
    waste = waste.copy()

    energy["timestamp"] = pd.to_datetime(
        energy["timestamp"],
        errors="coerce"
    )

    waste["timestamp"] = pd.to_datetime(
        waste["timestamp"],
        errors="coerce"
    )

    numeric_energy = [
        "energy_kwh",
        "units_produced"
    ]

    numeric_waste = [
        "waste_kwh",
        "waste_cost"
    ]

    for column in numeric_energy:

        energy[column] = pd.to_numeric(
            energy[column],
            errors="coerce"
        ).fillna(0)

    for column in numeric_waste:

        waste[column] = pd.to_numeric(
            waste[column],
            errors="coerce"
        ).fillna(0)

    energy = energy.dropna(
        subset=["timestamp"]
    )

    waste = waste.dropna(
        subset=["timestamp"]
    )

    return energy, waste


# =========================================================
# 7. PAGE HEADER
# =========================================================

st.markdown("""
<div style="
    color:#ffbd69;
    font-size:12px;
    font-weight:800;
    letter-spacing:3px;
    margin-bottom:12px;
">
    ⚡ SMART INDUSTRIAL ENERGY MONITORING
</div>

<h1 style="
    color:#ff9f43;
    font-size:34px;
    margin-bottom:8px;
">
    Energy & Waste Trends
</h1>

<p style="
    color:#aab7c4;
    font-size:15px;
">
    Monitor energy consumption, identify wastage
    and analyze factory performance over time.
</p>
""", unsafe_allow_html=True)


# =========================================================
# 8. LOAD DATABASE
# =========================================================

try:

    (
        energy_data,
        waste_data,
        selected_energy_table,
        table_details
    ) = get_database_data()

    energy_data, waste_data = clean_data(
        energy_data,
        waste_data
    )

except Exception as error:

    st.error(
        f"Database loading error: {error}"
    )

    st.stop()


st.caption(
    f"Energy source: {selected_energy_table} | "
    f"Waste source: {WASTE_TABLE}"
)


# =========================================================
# 9. CHECK DATA AVAILABILITY
# =========================================================

if energy_data.empty and waste_data.empty:

    st.warning(
        "No valid energy or waste records are available."
    )

    st.stop()


valid_dates = pd.concat([
    energy_data["timestamp"],
    waste_data["timestamp"]
]).dropna()


if valid_dates.empty:

    st.warning(
        "No valid timestamps found in the database."
    )

    st.stop()


min_date = valid_dates.min().date()
max_date = valid_dates.max().date()


# =========================================================
# 10. ANALYSIS FILTERS
# =========================================================

section_heading("Analysis Filters")

analysis_type = st.radio(
    "Select Analysis Period",
    ["Hourly", "Daily", "From-To"],
    horizontal=True
)


# =========================================================
# 11. DATE SELECTION
# =========================================================

if analysis_type == "Hourly":

    selected_date = st.date_input(
        "Select Date",
        value=max_date,
        min_value=min_date,
        max_value=max_date
    )

    start_date = selected_date
    end_date = selected_date

else:

    date_col1, date_col2 = st.columns(2)

    with date_col1:

        start_date = st.date_input(
            "From Date",
            value=min_date,
            min_value=min_date,
            max_value=max_date,
            key="from_date"
        )

    with date_col2:

        end_date = st.date_input(
            "To Date",
            value=max_date,
            min_value=min_date,
            max_value=max_date,
            key="to_date"
        )


if start_date > end_date:

    st.error(
        "Start date cannot be greater than end date."
    )

    st.stop()


# =========================================================
# 12. MACHINE AND PRODUCT FILTERS
# =========================================================

machine_values = sorted(
    set(
        energy_data["machine_id"]
        .dropna()
        .astype(str)
    )
    |
    set(
        waste_data["machine_id"]
        .dropna()
        .astype(str)
    )
)

product_values = sorted(
    set(
        energy_data["product_type"]
        .dropna()
        .astype(str)
    )
    |
    set(
        waste_data["product_type"]
        .dropna()
        .astype(str)
    )
)

filter_col1, filter_col2 = st.columns(2)

with filter_col1:

    selected_machine = st.selectbox(
        "Select Machine",
        ["All Machines"] + machine_values
    )

with filter_col2:

    selected_product = st.selectbox(
        "Select Product",
        ["All Products"] + product_values
    )


# =========================================================
# 13. APPLY FILTERS
# =========================================================

def apply_filters(df):

    start = pd.Timestamp(start_date)

    end = (
        pd.Timestamp(end_date)
        + pd.Timedelta(days=1)
    )

    result = df[
        (df["timestamp"] >= start)
        &
        (df["timestamp"] < end)
    ].copy()

    if selected_machine != "All Machines":

        result = result[
            result["machine_id"].astype(str)
            == selected_machine
        ]

    if selected_product != "All Products":

        result = result[
            result["product_type"].astype(str)
            == selected_product
        ]

    return result


filtered_energy = apply_filters(
    energy_data
)

filtered_waste = apply_filters(
    waste_data
)


# =========================================================
# 14. ENERGY CALCULATIONS
# =========================================================

total_energy = filtered_energy[
    "energy_kwh"
].sum()

total_waste = filtered_waste[
    "waste_kwh"
].sum()

total_waste_cost = filtered_waste[
    "waste_cost"
].sum()

total_units = filtered_energy[
    "units_produced"
].sum()

waste_percentage = (
    total_waste / total_energy * 100
    if total_energy > 0 else 0
)

number_of_days = (
    (end_date - start_date).days + 1
)

average_daily_energy = (
    total_energy / number_of_days
    if number_of_days > 0 else 0
)


# =========================================================
# 15. ENERGY SUMMARY
# =========================================================

# =========================================================
# 15. ENERGY SUMMARY - FULL EXACT VALUES
# =========================================================

section_heading("Energy Summary")

st.markdown("""
<style>

.energy-card {
    background: #14253c;
    border: 1px solid #294766;
    border-radius: 12px;
    padding: 18px 14px;
    min-height: 115px;
    width: 100%;
    box-sizing: border-box;
    overflow: visible;
}

.energy-label {
    color: #ffbd69;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 12px;
}

.energy-value {
    color: #ffffff;
    font-size: clamp(17px, 1.8vw, 25px);
    font-weight: 700;
    white-space: nowrap;
    letter-spacing: -0.5px;
}

</style>
""", unsafe_allow_html=True)


def energy_card(label, value):

    st.markdown(
        f"""
        <div class="energy-card">
            <div class="energy-label">
                {label}
            </div>
            <div class="energy-value">
                {value}
            </div>
        </div>
        """,
        unsafe_allow_html=True
    )


# First row

c1, c2, c3, c4 = st.columns(4)

with c1:
    energy_card(
        "Total Energy Consumption",
        f"{total_energy:,.2f} kWh"
    )

with c2:
    energy_card(
        "Total Energy Wasted",
        f"{total_waste:,.2f} kWh"
    )

with c3:
    energy_card(
        "Waste Cost",
        f"₹ {total_waste_cost:,.2f}"
    )

with c4:
    energy_card(
        "Waste Percentage",
        f"{waste_percentage:.2f}%"
    )


# Second row

c5, c6 = st.columns(2)

with c5:
    energy_card(
        "Total Units Produced",
        f"{total_units:,.0f}"
    )

with c6:
    energy_card(
        "Average Daily Energy",
        f"{average_daily_energy:,.2f} kWh"
    )


# =========================================================
# 16. PREPARE HOURLY OR DAILY DATA
# =========================================================

if analysis_type == "Hourly":

    energy_group = (
        filtered_energy
        .groupby(
            filtered_energy["timestamp"].dt.hour
        )["energy_kwh"]
        .sum()
    )

    waste_group = (
        filtered_waste
        .groupby(
            filtered_waste["timestamp"].dt.hour
        )["waste_kwh"]
        .sum()
    )

    time_data = pd.DataFrame({
        "Hour": range(24)
    })

    time_data["Energy Consumed"] = (
        time_data["Hour"]
        .map(energy_group)
        .fillna(0)
    )

    time_data["Energy Wasted"] = (
        time_data["Hour"]
        .map(waste_group)
        .fillna(0)
    )

    time_data["Hour"] = (
        time_data["Hour"]
        .astype(str)
        .str.zfill(2)
        + ":00"
    )

    x_column = "Hour"

else:

    energy_group = (
        filtered_energy
        .groupby(
            filtered_energy["timestamp"].dt.date
        )["energy_kwh"]
        .sum()
    )

    waste_group = (
        filtered_waste
        .groupby(
            filtered_waste["timestamp"].dt.date
        )["waste_kwh"]
        .sum()
    )

    all_days = pd.date_range(
        start=start_date,
        end=end_date,
        freq="D"
    )

    time_data = pd.DataFrame({
        "Date": all_days
    })

    time_data["Energy Consumed"] = [
        energy_group.get(day.date(), 0)
        for day in all_days
    ]

    time_data["Energy Wasted"] = [
        waste_group.get(day.date(), 0)
        for day in all_days
    ]

    x_column = "Date"


# =========================================================
# 17. ENERGY CONSUMPTION CHART
# =========================================================

section_heading("Energy Consumption Trends")

if not filtered_energy.empty:

    fig_energy = px.bar(
        time_data,
        x=x_column,
        y="Energy Consumed",
        title=f"{analysis_type} Energy Consumption",
        color_discrete_sequence=["#ff9f43"],
        labels={
            "Energy Consumed": "Energy (kWh)"
        }
    )

    fig_energy.update_layout(
        template="plotly_dark",
        paper_bgcolor="#101f34",
        plot_bgcolor="#101f34",
        font_color="#ffffff",
        height=400
    )

    st.plotly_chart(
        fig_energy,
        use_container_width=True
    )

else:

    st.info(
        "No energy consumption records for this selection."
    )


# =========================================================
# 18. ENERGY WASTAGE CHART
# =========================================================

section_heading("Energy Wastage Trends")

if not filtered_waste.empty:

    fig_waste = px.bar(
        time_data,
        x=x_column,
        y="Energy Wasted",
        title=f"{analysis_type} Energy Wastage",
        color_discrete_sequence=["#ef5350"],
        labels={
            "Energy Wasted": "Wastage (kWh)"
        }
    )

    fig_waste.update_layout(
        template="plotly_dark",
        paper_bgcolor="#101f34",
        plot_bgcolor="#101f34",
        font_color="#ffffff",
        height=400
    )

    st.plotly_chart(
        fig_waste,
        use_container_width=True
    )

else:

    st.info(
        "No wastage records for this selection."
    )


# =========================================================
# 19. CONSUMPTION VS WASTAGE
# =========================================================

section_heading("Consumption vs Wastage")

if not time_data.empty:

    fig_comparison = px.line(
        time_data,
        x=x_column,
        y=[
            "Energy Consumed",
            "Energy Wasted"
        ],
        markers=True,
        title="Energy Comparison",
        color_discrete_sequence=[
            "#ff9f43",
            "#ef5350"
        ]
    )

    fig_comparison.update_layout(
        template="plotly_dark",
        paper_bgcolor="#101f34",
        plot_bgcolor="#101f34",
        font_color="#ffffff",
        height=430,
        yaxis_title="Energy (kWh)"
    )

    st.plotly_chart(
        fig_comparison,
        use_container_width=True
    )


# =========================================================
# 20. MACHINE-WISE WASTAGE
# =========================================================

section_heading("Machine-wise Energy Wastage")

if not filtered_waste.empty:

    machine_data = (
        filtered_waste
        .groupby("machine_id")["waste_kwh"]
        .sum()
        .reset_index()
        .sort_values(
            "waste_kwh",
            ascending=False
        )
    )

    fig_machine = px.bar(
        machine_data,
        x="machine_id",
        y="waste_kwh",
        title="Machine-wise Wastage",
        color_discrete_sequence=["#ff7043"]
    )

    fig_machine.update_layout(
        template="plotly_dark",
        paper_bgcolor="#101f34",
        plot_bgcolor="#101f34",
        font_color="#ffffff",
        height=400
    )

    st.plotly_chart(
        fig_machine,
        use_container_width=True
    )

else:

    st.info(
        "No machine-wise wastage records available."
    )


# =========================================================
# 21. PRODUCT-WISE WASTAGE
# =========================================================

section_heading("Product-wise Energy Wastage")

if not filtered_waste.empty:

    product_data = (
        filtered_waste
        .groupby("product_type")["waste_kwh"]
        .sum()
        .reset_index()
        .sort_values(
            "waste_kwh",
            ascending=False
        )
    )

    fig_product = px.bar(
        product_data,
        x="product_type",
        y="waste_kwh",
        title="Product-wise Wastage",
        color_discrete_sequence=["#42a5f5"]
    )

    fig_product.update_layout(
        template="plotly_dark",
        paper_bgcolor="#101f34",
        plot_bgcolor="#101f34",
        font_color="#ffffff",
        height=400
    )

    st.plotly_chart(
        fig_product,
        use_container_width=True
    )

else:

    st.info(
        "No product-wise wastage records available."
    )


# =========================================================
# 22. DETAILED RECORDS
# =========================================================

section_heading("Detailed Records")

tab1, tab2 = st.tabs([
    "Energy Records",
    "Waste Records"
])

with tab1:

    st.subheader("Energy Consumption Records")

    if not filtered_energy.empty:

        st.write(
            f"Total records: {len(filtered_energy):,}"
        )

        st.dataframe(
            filtered_energy,
            use_container_width=True,
            hide_index=True
        )

        st.download_button(
            "Download Energy Records",
            data=filtered_energy.to_csv(
                index=False
            ).encode("utf-8"),
            file_name="wattwise_energy_records.csv",
            mime="text/csv"
        )

    else:

        st.warning(
            "No energy records found for the selected filters."
        )


with tab2:

    st.subheader("Energy Waste Records")

    if not filtered_waste.empty:

        st.write(
            f"Total records: {len(filtered_waste):,}"
        )

        st.dataframe(
            filtered_waste,
            use_container_width=True,
            hide_index=True
        )

        st.download_button(
            "Download Waste Records",
            data=filtered_waste.to_csv(
                index=False
            ).encode("utf-8"),
            file_name="wattwise_waste_records.csv",
            mime="text/csv"
        )

    else:

        st.warning(
            "No waste records found for the selected filters."
        )


# =========================================================
# 23. COMPLETE TREND REPORT
# =========================================================

section_heading("Download Analytics Report")

report = time_data.to_csv(
    index=False
).encode("utf-8")

st.download_button(
    label="Download Energy & Waste Trends CSV",
    data=report,
    file_name="wattwise_energy_waste_trends.csv",
    mime="text/csv"
)


# =========================================================
# 24. FOOTER
# =========================================================

st.markdown("""
<hr>

<div style="
    text-align:center;
    color:#8998a8;
    font-size:12px;
    padding:15px;
">
    ⚡ WATTWISE | SMART INDUSTRIAL ENERGY MONITORING
</div>
""", unsafe_allow_html=True)
