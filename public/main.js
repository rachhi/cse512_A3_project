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

// Function to create the map
async function createMap() {
  // Load data and geojson files
  const customData = await loadData();
  const width = 960;
  const height = 600;
  
  // Load US topojson data
  const us = await d3.json("https://cdn.jsdelivr.net/npm/vega-datasets@2.8.0/data/us-10m.json");

  // Set up color scale
  const colorVariables = ["median_hh_income", "pct_pop_in_fooddesert"];
  const selectedVariable = colorVariables[0]; // Just an example, you can make this dynamic

  const colorDataByFIPS = new Map();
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

  const counties = topojson.feature(us, us.objects.counties);
  const states = topojson.feature(us, us.objects.states);

  const projection = d3.geoAlbersUsa().fitSize([width, height], states);
  const path = d3.geoPath().projection(projection);

  // Create SVG container
  const svg = d3.create("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .attr("style", "max-width: 100%; height: auto;");

  const g = svg.append("g");

  // Create tooltip div
  const tooltip = d3.select("body")
    .append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(0, 0, 0, 0.8)")
    .style("color", "white")
    .style("padding", "8px")
    .style("border-radius", "4px")
    .style("font-size", "12px")
    .style("opacity", 0);

  // Create counties layer
  const countyFeatures = counties.features;
  const group = g.append("g").attr("class", "counties");

  group.selectAll("path")
    .data(countyFeatures)
    .join("path")
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25)
    .attr("fill", d => {
      const val = colorDataByFIPS.get(+d.id);
      return val != null ? colorScale(val) : "#ccc";
    })
    .on("mouseover", function(event, d) {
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
          % pop in Food Desert: ${countyData.pct_pop_in_fooddesert ?? "N/A"}<br>
          Obesity Prevalence: ${countyData.obesity_rate ?? "N/A"}%
        `);
    })
    .on("mouseout", function() {
      d3.select(this)
        .attr("stroke", "#aaa")
        .attr("stroke-width", 0.25);
      tooltip.style("opacity", 0);
    });

  // Add state borders
  g.append("g")
    .attr("class", "states")
    .selectAll("path")
    .data(states.features)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "black")
    .attr("stroke-width", 1)
    .attr("d", path)
    .on("mouseover", function(event, d) {
      const stateId = d.id;
      tooltip
        .style("opacity", 1)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 30) + "px")
        .html(`<strong>State ID: ${stateId}</strong>`);
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0);
    });

  // Add zoom and pan behavior
  const zoom = d3.zoom()
    .scaleExtent([1, 8])
    .on("zoom", (event) => {
      g.attr("transform", event.transform);
    });

  svg.call(zoom);

  // Append the SVG to the map div
  document.getElementById("map").appendChild(svg.node());
}

// Call createMap when the page loads
createMap();
