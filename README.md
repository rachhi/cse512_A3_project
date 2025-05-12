# Health outcomes related to food security and government assistance across US counties

The files in the [public](/public) directory are deployed to: https://cse512.pages.cs.washington.edu/25sp/a3/health-outcomes-related-to-food-security-and-government-assistance-across-us-counties

# Write Up Below: 

Food stability, income disparity, and general health of the overall US population are all topics of major concern. 
In this assignment, the overall question we aimed to answer is: Does our proximity to a variety of foods paired with 
our average income(s) affect our general health? For our interactive image webpage, we used existing datasets from 
the Rural Health Info page (https://www.ruralhealthinfo.org/), the published US Census Surveys 
(https://www.census.gov/programs-surveys/saipe/guidance-geographies/districts-counties.html), and from a 2020 census related 
to Title 1 funding (https://journalistsresource.org/economics/2020-census-title-i-maps/) to try to understand how
food security relates to health outcomes across the United States. The latter dataset was also partial inspiration for 
the format of our maps, though the visualization we published required more data cleaning and aggregation. To that end, 
we compiled measures of health, socio-economic status, and goverment support; we combined datasets of diabetes prevalence, 
obesity prevalence, income measures, educational attainment, and federal government support for public schools in the county. All 
features but the school funding were already organized by county. As a proxy for federal support for school funding, we found a 
dataset of title 1 schools and school districts. The Title 1 Program provides additional federal funding support for schools where 
more than 40% of the students are low-income or below the poverty line. To add this data to our existing dataset, we summed the total 
amount of Title 1 funding per school district in a county and calculated the average amount of funding per low-income child in the county. 
Altogether, we hope this dataset can offer insight into the complex intersectionality of health outcomes, socio-economic status, and 
government support across the United States. Primary evaluation of our depicted visualization answers our intended question, 
by showing that a lower income and closer proximity to a food desert does not correlate directly to more funding in schools or 
lower obesity rates meaning residents cannot afford or get access to healthy foods needed to improve their health. 
These results were best conveyed by the interactive aspects of our visualizations.

The design involves a base plot of the US, broken into individual counties. Users can choose which main variable they would like to 
look at, including average income, percentage of population in a food desert, obesity prevalence, and Title 1 funding per child, 
by selecting from a dropdown bar as the primary interaction. They can also filter by rural or urban areas with animations occuring 
between each selection. Viewers can zoom in or out on the map to identify individual counties, and they can hover over an area to get 
information on other factors, such as obesity rates, title I school funding, and county identifiers via tooltips. A button is also 
given as an option to reset the orientation of the map, since viewers can pan and drag the map around the site. These secondary 
interactions help evaluate the given data further. General visual encodings involve a color scale to depict density, i.e dark purple 
corresponds to close proximity to food stores and high average income and vice versa for light purple. The scaling is explained by the 
corresponding legend, and written prompts are given to help the viewers better understand the intended layout. It is important to note 
that there was some deliberation on which interactive designs to implement. Other choices included showing a separate scatter plot in a 
tooltip that plotted income against obesity rates and creating a button option as an interaction instead of dropdown. The scatterplots 
were deemed as possibly overwhelming the visualization, so it was not implemented. The button option was less visually appealing, 
so we opted for a dropdown menu instead.

Once an outline for the visualization was created, we were able to begin working. The base plot and various data sets were expanded 
on from one group member's previous work, which is explained further below. The data was cleaned and consolidated into a single JSON 
object. Once a proper dataset was available, the visualization was plotted via D3. Extra visual encodings and designs were implemented 
via the given .html file, while the overall site design was left as is. The only other external resource used was ChatGPT, 
which aided in error analysis for certain coding issues that arose when shifting from python to java. 

# Team Roles and Time Estimates: 
The development process was collaborative and work was distributed relatively evenly. Raveena Chibbler provided the base plot and 
data sets from previous work, cleaned all data, and developed tooltips for the plots. Rohit Kamath made the visualization with
D3 in java, implemented the primary interactions, and assisted with other interactions. Anna Hale handled the visual encodings, 
assisted with other interactions, and organized the styling and publishing of the site. Each member spent roughly 8-10 hours each 
developing the visualization, with troubleshooting and publishing taking an additional 2-3 hours in total. Creating the visualization
itself was fairly straightforward, but the error analysis when trying to upload it to the desired site and converting from pre-existing 
python code to java was more difficult to execute. Overall, we believe that our visualization answers our question in an inviting and 
concise manner, with the group work being beneficial to the development process.  

