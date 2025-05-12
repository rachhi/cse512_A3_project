// Load and preprocess data
// this is a fake change 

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

  const width = 1060;
  const height = 700;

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
    .attr("transform", `translate(${width - 260}, 40)`);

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
    .on("zoom", (event) => {
      g.attr("transform", event.transform);
    });
  
  // Apply zoom behavior
  svg.call(zoom);
  
  // Double-click resets zoom
  svg.on("dblclick.zoom", () => {
    svg.transition()
      .duration(750)
      .call(zoom.transform, initialTransform);
  });
  
  // Reset Zoom button logic
const resetButton = document.getElementById("reset-zoom-btn");
if (resetButton) {
  resetButton.addEventListener("click", () => {
    svg.transition()
      .duration(750)
      .call(zoom.transform, d3.zoomIdentity);
  });
}
  
  drawMap(currentVariable, currentMetroFilter);
}

const bivariateColors = [
  "#e8e8e8", "#ace4e4", "#5ac8c8",  // Low Y 
  "#dfb0d6", "#a5add3", "#5698b9",  // Mid Y
  "#be64ac", "#8c62aa", "#3b4994"   // High Y
];

const bivariateLabels = [
  "Low/Low", "Med/Low", "High/Low",
  "Low/Med", "Med/Med", "High/Med",
  "Low/High", "Med/High", "High/High"
];

function handleMouseOver_bimap(event, d) {
  const countyData = customData.find(row => +row.fips === +d.id);
  if (!countyData) return; // Avoid null errors

  d3.select(this)
    .attr("stroke", "black")
    .attr("stroke-width", 1.5);

  tooltip.transition().duration(200).style("opacity", 1);

  tooltip
    .style("left", (event.pageX + 10) + "px")
    .style("top", (event.pageY - 30) + "px")
    .html(`
      <strong>${countyData.name ?? "Unknown County"}, ${countyData.state ?? ""}</strong><br>
      Median Income: $${countyData.median_hh_income?.toLocaleString() ?? "N/A"}<br>
      % in Food Desert: ${countyData.pct_pop_in_fooddesert ?? "N/A"}<br>
      Avg. Title 1 Funds per Child: ${countyData.funds_per_child ?? "N/A"}<br>
      Obesity Prevalence: ${countyData.pct_obese ?? "N/A"}%
    `);
}

function handleMouseOut_bimap() {
  d3.select(this)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25);

  tooltip.transition().duration(200).style("opacity", 0);
}

async function drawBivariateMap(varX, varY, containerId = "bivariate-map") {
  customData = await loadData();

  const width = 1060, height = 700;
  const us = await d3.json("https://cdn.jsdelivr.net/npm/vega-datasets@2.8.0/data/us-10m.json");
  const counties = topojson.feature(us, us.objects.counties);
  const states = topojson.feature(us, us.objects.states);

  const svg = d3.select(`#${containerId}`)
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("style", "max-width: 100%; height: auto;");

  const projection = d3.geoAlbersUsa().fitSize([width, height], states);
  const path = d3.geoPath().projection(projection);

  const validData = customData.filter(d => d[varX] != null && d[varY] != null);
  const xQuantile = d3.scaleQuantile().domain(validData.map(d => +d[varX])).range([0, 1, 2]);
  const yQuantile = d3.scaleQuantile().domain(validData.map(d => +d[varY])).range([0, 1, 2]);

  const valueMap = new Map();
  for (const d of validData) {
    const x = xQuantile(+d[varX]);
    const y = yQuantile(+d[varY]);
    valueMap.set(+d.fips, { x, y });
  }

  const colorFor = (d) => {
    const value = valueMap.get(+d.id);
    if (!value) return "#ccc";
    return bivariateColors[value.y * 3 + value.x];
  };

  svg.append("g")
    .selectAll("path")
    .data(counties.features)
    .join("path")
    .attr("fill", colorFor)
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25);

  svg.append("g")
    .selectAll("path")
    .data(states.features)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "black")
    .attr("stroke-width", 1)
    .attr("d", path);

  svg.append("g")
    .selectAll("path")
    .data(counties.features)
    .join("path")
    .attr("fill", colorFor)
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25)
    .on("mouseover", handleMouseOver_bimap)
    .on("mouseout", handleMouseOut_bimap);

    const zoom1 = d3.zoom()
      .scaleExtent([1, 8])
      .on("zoom", (event) => {
        svg.attr("transform", event.transform);
      });
    
    // Apply zoom behavior
    svg.call(zoom1);
    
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
      const fips = +d.id;
      const data = customData.find(row => +row.fips === fips);
      if (!data) return "#333";

      const isFilteredOut =
        (metroFilter === "metro" && data.metro !== true) ||
        (metroFilter === "rural" && data.metro !== false);

      if (isFilteredOut) return "#999";

      const val = colorDataByFIPS.get(fips);
      return val != null ? colorScale(val) : "#ccc";
    });
  createLegend(colorScale,selectedVariable);
}

// Tooltip handlers
function handleMouseOver(event, d) {
  const countyData = customData.find(row => +row.fips === +d.id);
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
      % in Food Desert: ${countyData.pct_pop_in_fooddesert ?? "N/A"}<br>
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
// Create main legend
function createLegend(colorScale, selectedVariable) {
  const legendWidth = 280;
  const legendHeight = 10;

  // Clear previous legend
  const container = d3.select("#map-legend");
  container.selectAll("*").remove();

  const svg = container.append("svg")
    .attr("width", legendWidth)
    .attr("height", 40);

  const defs = svg.append("defs");
  const gradientId = "legend-gradient";

  // Define gradient
  const gradient = defs.append("linearGradient")
    .attr("id", gradientId)
    .attr("x1", "0%").attr("x2", "100%")
    .attr("y1", "0%").attr("y2", "0%");

  const colorRange = colorScale.range();
  colorRange.forEach((color, i) => {
    gradient.append("stop")
      .attr("offset", `${(i / (colorRange.length - 1)) * 100}%`)
      .attr("stop-color", color);
  });

  const rectPadding = 10;

  svg.append("rect")
    .attr("x", rectPadding)
    .attr("width", legendWidth - 2 * rectPadding)
    .attr("y", 0)
    .attr("height", legendHeight)
    .style("fill", `url(#${gradientId})`);

  const [min, max] = colorScale.domain();
  const xScale = d3.scaleLinear()
    .domain([min, max])
    .range([rectPadding, legendWidth - rectPadding]);

  const axis = d3.axisBottom(xScale)
    .ticks(6)
    .tickSize(6)
    .tickFormat(d3.format(".2s"));

  svg.append("g")
    .attr("transform", `translate(${rectPadding}, ${legendHeight})`)
    .call(axis);

  svg.append("text")
    .attr("x", 0)
    .attr("y", legendHeight + 30)
    .style("font-size", "12px")
    .text(selectedVariable.replace(/_/g, " ").toUpperCase());


    
}

function createBivariateLegendDiagonal(colors, labels = [""], size = 24) {
  const n = 3; // 3x3 matrix
  const arrowId = "arrowhead";
  const padding = 40;
  const fullSize = size * n;

  const svg = d3.create("svg")
    .attr("width", fullSize + padding * 2)
    .attr("height", fullSize + padding * 2)
    .attr("font-family", "sans-serif")
    .attr("font-size", 10);

  // Define arrow marker
  svg.append("defs").append("marker")
    .attr("id", arrowId)
    .attr("viewBox", "0 0 10 10")
    .attr("refX", 6)
    .attr("refY", 5)
    .attr("markerWidth", 6)
    .attr("markerHeight", 6)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,0L10,5L0,10Z")
    .attr("fill", "black");

  const g = svg.append("g")
    .attr("transform", `translate(${padding}, ${padding})`);

  // Draw legend boxes
  d3.cross(d3.range(n), d3.range(n)).forEach(([i, j]) => {
    g.append("rect")
      .attr("width", size)
      .attr("height", size)
      .attr("x", i * size)
      .attr("y", (n - 1 - j) * size)
      .attr("fill", colors[j * n + i])
      .append("title")
      .text(`X: ${labels[i] || ""}, Y: ${labels[j] || ""}`);
  });

  // Axes with arrows
  g.append("line")
    .attr("x1", 0)
    .attr("y1", fullSize)
    .attr("x2", fullSize)
    .attr("y2", fullSize)
    .attr("stroke", "black")
    .attr("stroke-width", 1.5)
    .attr("marker-end", `url(#${arrowId})`);

  g.append("line")
    .attr("x1", 0)
    .attr("y1", fullSize)
    .attr("x2", 0)
    .attr("y2", 0)
    .attr("stroke", "black")
    .attr("stroke-width", 1.5)
    .attr("marker-end", `url(#${arrowId})`);

  // Labels
  svg.append("text")
    .attr("x", padding + fullSize / 2)
    .attr("y", padding + fullSize + 20)
    .attr("text-anchor", "middle")
    .attr("font-weight", "bold")
    .text("% In Food Deserts");

  svg.append("text")
    .attr("transform", `translate(${padding - 20}, ${padding + fullSize / 2}) rotate(-90)`)
    .attr("text-anchor", "middle")
    .attr("font-weight", "bold")
    .text("Funds Per Child");

  return svg.node();
}

// Init
createMap();
drawBivariateMap("pct_pop_in_fooddesert", "funds_per_child", "bivariate-map");

const bilegend = createBivariateLegendDiagonal(bivariateColors, ['']);
document.getElementById("bilegend-container").appendChild(bilegend);