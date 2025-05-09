// Load and preprocess data
async function loadData() {
  const response = await fetch("all_data_health_social_outcomes.json");
  const raw = await response.json();

  const keys = Object.keys(raw);
  const n = Object.values(raw[keys[0]]).length;

  const customData = Array.from({ length: n }, (_, i) => {
    const row = {};
    for (const key of keys) {
      let value = raw[key][i];

      if (key === "fips") {
        value = value != null ? value.toString().padStart(5, "0") : null;
      }

      if (key === "metro") {
        if (value === "yes") value = true;
        else if (value === "no") value = false;
        else value = null;
      }

      row[key] = value;
    }
    return row;
  });

  // ✅ Move console.log here so it logs actual data
  console.log("Sample metro values:", customData.slice(0, 10).map(d => d.metro));

  return customData;
}

// Global variables
let customData = [];
let colorDataByFIPS = new Map();
let currentVariable = "median_hh_income";
let currentMetroFilter = "both";

let svg, g, path, tooltip, countySelection;

// Build base map and handlers
async function createMap() {
  customData = await loadData();

  const width = 960;
  const height = 600;

  const us = await d3.json("https://cdn.jsdelivr.net/npm/vega-datasets@2.8.0/data/us-10m.json");
  const counties = topojson.feature(us, us.objects.counties);
  const states = topojson.feature(us, us.objects.states);

  const projection = d3.geoAlbersUsa().fitSize([width, height], states);
  path = d3.geoPath().projection(projection);

  svg = d3.select("#map").append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("style", "max-width: 100%; height: auto;");

    const legendGroup = svg.append("g")
    .attr("class", "legend")
    .attr("transform", "translate(510, 40)"); 

  g = svg.append("g");


  tooltip = d3.select("body").append("div")
    .attr("class", "tooltip")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0, 0, 0, 0.8)")
    .style("color", "white")
    .style("padding", "8px")
    .style("border-radius", "4px")
    .style("font-size", "12px")
    .style("opacity", 0);

  countySelection = g.append("g")
    .attr("class", "counties")
    .selectAll("path")
    .data(counties.features)
    .join("path")
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25)
    .on("mouseover", handleMouseOver)
    .on("mouseout", handleMouseOut);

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
    .on("zoom", (event) => g.attr("transform", event.transform));

  svg.call(zoom);

  drawMap(currentVariable, currentMetroFilter);
}

// Draw or update map fill with transitions
function drawMap(selectedVariable, metroFilter = "both") {
  colorDataByFIPS.clear();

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

  countySelection.transition().duration(1000)
    .attr("fill", d => {
      const fips = d.id.toString().padStart(5, "0"); // ✅ ensure fips is string
      const data = customData.find(row => row.fips === fips);
      if (!data) return "#333";

      const isFilteredOut =
        (metroFilter === "metro" && data.metro !== true) ||
        (metroFilter === "rural" && data.metro !== false);

      if (isFilteredOut) return "#999";

      const val = colorDataByFIPS.get(+fips);
      return val != null ? colorScale(val) : "#ccc";
    });
}

// Tooltip handlers
function handleMouseOver(event, d) {
  const fips = d.id.toString().padStart(5, "0");
  const countyData = customData.find(row => row.fips === fips);
  d3.select(this)
    .attr("stroke", "black")
    .attr("stroke-width", 1.5);

  tooltip
    .style("opacity", 1)
    .style("left", (event.pageX + 10) + "px")
    .style("top", (event.pageY - 30) + "px")
    .html(`
      <strong>${countyData.name}, ${countyData.state}</strong><br>
      Median Income: $${countyData.median_hh_income?.toLocaleString() ?? "N/A"}<br>
      Ratio of Pop. in Food Desert: ${countyData.pct_pop_in_fooddesert ?? "N/A"}<br>
      Obesity Prevalence: ${countyData.pct_obese ?? "N/A"}%
    `);
}

function handleMouseOut() {
  d3.select(this)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25);
  tooltip.style("opacity", 0);
}

// Event listeners
document.getElementById("variable-select").addEventListener("change", (event) => {
  currentVariable = event.target.value;
  drawMap(currentVariable, currentMetroFilter);
});

document.getElementById("metro-filter").addEventListener("change", (event) => {
  currentMetroFilter = event.target.value;
  drawMap(currentVariable, currentMetroFilter);
});

function makeLegend(colorScale, selectedVariable) {
  const legendWidth = 240;
  const legendHeight = 10;
  const legendGroup = svg.select(".legend");


  legendGroup.selectAll("*").remove();


  const [min, max] = colorScale.domain();
  const xScale = d3.scaleLinear()
    .domain([min, max])
    .range([0, legendWidth]);

  
  const colorRange = colorScale.range();
  const step = legendWidth / colorRange.length;

  legendGroup.selectAll("rect")
    .data(colorRange)
    .join("rect")
    .attr("x", (_, i) => i * step)
    .attr("y", 0)
    .attr("width", step)
    .attr("height", legendHeight)
    .attr("fill", d => d);


  const axis = d3.axisBottom(xScale)
    .tickSize(6)
    .ticks(6)
    .tickFormat(d3.format(".2s"));

  legendGroup.append("g")
    .attr("transform", `translate(0, ${legendHeight})`)
    .call(axis);


  legendGroup.append("text")
    .attr("x", 0)
    .attr("y", -6)
    .style("font-size", "12px")
    .text(selectedVariable.replace(/_/g, " ").toUpperCase());
}
// Init
createMap();
