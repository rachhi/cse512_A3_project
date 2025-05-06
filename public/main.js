console.log("Add your visualizations here!");

// RK - Note: When copying this into observable, chunk the code into separate cells. 
// It shows up with errors here, I'll try to figure out why it is here - might be my local environment?

// Directly use `d3` and `topojson` from Observable's built-in cells
d3 = require('d3@7')

// Define dimensions
width = 960
height = 600

// Require the TopoJSON client library
topojson = require("topojson-client@3")

// Load TopoJSON data from vega-datasets
us = d3.json("https://cdn.jsdelivr.net/npm/vega-datasets@2.8.0/data/us-10m.json")

// First, let's examine the TopoJSON structure to understand what objects are available
dataStructure = {
  const data = await us
  return Object.keys(data.objects)
}

// Extract features based on the available objects
counties = {
  const data = await us
  return topojson.feature(data, data.objects.counties)
}

states = {
  const data = await us
  return topojson.feature(data, data.objects.states)
}

// Set up the projection and path generator - use states for fitting
projection = {
  const stateFeatures = await states
  return d3.geoAlbersUsa().fitSize([width, height], stateFeatures)
}

path = d3.geoPath().projection(projection)

// Create the SVG container
svg = d3.create("svg")
  .attr("width", width)
  .attr("height", height)
  .attr("viewBox", [0, 0, width, height])
  .attr("style", "max-width: 100%; height: auto;")

// Create a container group for all map elements
g = svg.append("g")

// Create tooltip div
tooltip = d3.select(document.body)
  .append("div")
  .style("position", "absolute")
  .style("pointer-events", "none")
  .style("background", "rgba(0, 0, 0, 0.8)")
  .style("color", "white")
  .style("padding", "8px")
  .style("border-radius", "4px")
  .style("font-size", "12px")
  .style("opacity", 0)

// Add county borders
counties_layer = {
  const countyFeatures = await counties
  
  return g.append("g")
    .attr("class", "counties")
    .selectAll("path")
    .data(countyFeatures.features)
    .join("path")
    .attr("fill", "white")
    .attr("d", path)
    .attr("stroke", "#aaa")
    .attr("stroke-width", 0.25)
    .on("mouseover", function(event, d) {
      const countyId = d.id
      
      d3.select(this).attr("fill", "#f0f0f0")
      
      tooltip
        .style("opacity", 1)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 30) + "px")
        .html(`<strong>County ID: ${countyId}</strong>`)
    })
    .on("mouseout", function() {
      d3.select(this).attr("fill", "white")
      tooltip.style("opacity", 0)
    })
}

// Add state borders
states_layer = {
  const stateFeatures = await states
  
  return g.append("g")
    .attr("class", "states")
    .selectAll("path")
    .data(stateFeatures.features)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "black")
    .attr("stroke-width", 1)
    .attr("d", path)
    .on("mouseover", function(event, d) {
      const stateId = d.id
      
      tooltip
        .style("opacity", 1)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 30) + "px")
        .html(`<strong>State ID: ${stateId}</strong>`)
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0)
    })
}

// Add zoom and pan behavior
zoom = d3.zoom()
  .scaleExtent([1, 8])
  .on("zoom", (event) => {
    g.attr("transform", event.transform)
  })

svg.call(zoom)

// Return the SVG element
svg.node()
