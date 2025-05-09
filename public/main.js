// Function to load the JSON data
async function loadData() {
  const response = await fetch("all_data_health_social_outcomes.json");  // Change to correct path if needed
  const raw = await response.json();

  const keys = Object.keys(raw);
  const n = Object.values(raw[keys[0]]).length;

  const customData = Array.from({ length: n }, (_, i) => {
    const row = {};
    for (const key of keys) {
      let value = raw[key][i];

      // Handle missing fips safely and pad if it's valid
      if (key === "fips") {
        if (value != null) {
          value = value.toString().padStart(5, "0");
        } else {
          value = null;
        }
      }

      row[key] = value;
    }
    return row;
  });

  return customData;
}

let currentMetroFilter = "both"; // 'both', 'metro', or 'rural'

const colorVariables = [
  { value: "median_hh_income", label: "Median Household Income" },
  { value: "pct_pop_in_fooddesert", label: "% in Food Desert" },
  { value: "pct_obese", label: "Obesity Prevalence" }
];


let customData = [];
let colorDataByFIPS = new Map();
let countySelection;

async function createMap() {
  customData = await loadData();
  drawMap("median_hh_income", currentMetroFilter);
}

async function drawMap(selectedVariable, metroFilter = "both") {
  const width = 960;
  const height = 600;

  const us = await d3.json("https://cdn.jsdelivr.net/npm/vega-datasets@2.8.0/data/us-10m.json");
  const counties = topojson.feature(us, us.objects.counties);
  const states = topojson.feature(us, us.objects.states);

  colorDataByFIPS = new Map();
  for (const d of customData) {
    const fips = +d.fips;
    const val = +d[selectedVariable];
    if (!isNaN(fips) && !isNaN(val)) {
      colorDataByFIPS.set(fips, val);
    }
  }

  const colorScale = d3.scaleQuantize()
    .domain(d3.extent(Array.from(colorDataByFIPS.values())))
    .range(d3.schemePurples[9]);

  const projection = d3.geoAlbersUsa().fitSize([width, height], states);
  const path = d3.geoPath().projection(projection);

  d3.select("#map").selectAll("*").remove(); // Clear old map
  const svg = d3.select("#map").append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("style", "max-width: 100%; height: auto;");
  
  // Add SVG defs for hatch pattern
const defs = svg.append("defs");

defs.append("pattern")
  .attr("id", "filteredPattern")
  .attr("patternUnits", "userSpaceOnUse")
  .attr("width", 6)
  .attr("height", 6)
  .append("path")
  .attr("d", "M0,0 l6,6 M6,0 l-6,6")
  .attr("stroke", "#999")
  .attr("stroke-width", 1);

  const g = svg.append("g");

  const tooltip = d3.select("body").select("div.tooltip")?.empty()
    ? d3.select("body").append("div").attr("class", "tooltip")
    : d3.select("body").select("div.tooltip");

  tooltip
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0, 0, 0, 0.8)")
    .style("color", "white")
    .style("padding", "8px")
    .style("border-radius", "4px")
    .style("font-size", "12px")
    .style("opacity", 0);

  const group = g.append("g").attr("class", "counties");

  countySelection = group.selectAll("path")
    .data(counties.features)
    .join("path")
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25)
    .attr("fill", d => {
  const data = customData.find(row => +row.fips === +d.id);
  if (!data) return "#333";

  const isMetro = data.metro === true;
  const isFilteredOut = (
    (metroFilter === "metro" && !isMetro) ||
    (metroFilter === "rural" && isMetro)
  );

  if (isFilteredOut) return "url(#filteredPattern)";

  const val = colorDataByFIPS.get(+d.id);
  return val != null ? colorScale(val) : "#ccc";
})

    .on("mouseover", function (event, d) {
      const countyData = customData.find(row => +row.fips === +d.id);
      d3.select(this).attr("stroke", "black").attr("stroke-width", 1.5);

    let content = `
      <strong>${countyData?.name ?? "Unknown"}, ${countyData?.state ?? ""}</strong><br>
      Median Income: $${countyData?.median_hh_income?.toLocaleString() ?? "N/A"}<br>
      % pop in Food Desert: ${countyData?.pct_pop_in_fooddesert ?? "N/A"}<br>
      Obesity Prevalence: ${countyData?.pct_obese ?? "N/A"}%
    `;

    const isMetro = countyData?.metro === true;
    if (
      (metroFilter === "metro" && !isMetro) ||
      (metroFilter === "rural" && isMetro)
    ) {
      content += `<br><em>(Filtered out)</em>`;
    }

    tooltip
      .style("opacity", 1)
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY - 30) + "px")
      .html(content);
  })

    .on("mouseout", function () {
      d3.select(this).attr("stroke", "#aaa").attr("stroke-width", 0.25);
      tooltip.style("opacity", 0);
    });

  g.append("g")
    .attr("class", "states")
    .selectAll("path")
    .data(states.features)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "black")
    .attr("stroke-width", 1)
    .attr("d", path);

  const zoom = d3.zoom()
    .scaleExtent([1, 8])
    .on("zoom", (event) => {
      g.attr("transform", event.transform);
    });

  svg.call(zoom);
}

// Call createMap when the page loads
createMap();

const variableSelect = document.getElementById("variable-select");
const metroSelect = document.getElementById("metro-filter");

let currentVariable = variableSelect.value;

variableSelect.addEventListener("change", (event) => {
  currentVariable = event.target.value;
  drawMap(currentVariable, currentMetroFilter);
});

metroSelect.addEventListener("change", (event) => {
  currentMetroFilter = event.target.value;
  drawMap(currentVariable, currentMetroFilter);
});


