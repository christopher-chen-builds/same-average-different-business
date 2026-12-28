import type {Id} from './model.js';

const apple = 'https://www.sec.gov/Archives/edgar/data/320193/000032019324000123/aapl-20240928.htm';
const amazon = 'https://www.sec.gov/Archives/edgar/data/1018724/000101872425000004/';
const example = 'Original fictional example by Christopher Chen. No external observations.';

type Chapter = {
  title:string, short:string, type:string, labels:[string,string], metric:string,
  intro:string, ask:string, guesses:string[], answer:number, share:string,
  units:string, numerator:string, denominator:string, note:string, source:string,
  links:[string,string][], method:string
};

export const chapters:Record<Id,Chapter> = {
  twins:{
    title:'Two companies, one headline.', short:'Equal margins', type:'Fictional example',
    labels:['Company A','Company B'], metric:'Profit margin',
    intro:'Both keep $30 of every $100 in sales. Each splits sales evenly between two lines.',
    ask:'Which margin falls further?', guesses:['Company A','Company B','Both equally'], answer:0,
    share:'Line 1 share of sales', units:'Dollars per $100 in sales', numerator:'Profit', denominator:'Sales',
    note:'Shift $10 of each $100 from Line 2 to Line 1 at both companies. Line margins stay fixed.',
    source:example, links:[],
    method:'Divide profit by sales. Company A has a 40-point gap between its line margins. Company B has a 10-point gap. Moving the same share of sales has four times the effect at A. The lines have no fixed costs or capacity limits in this example.'
  },
  renewals:{
    title:'Better everywhere, worse overall.', short:'Subscription renewals', type:'Fictional example',
    labels:['Year 1','Year 2'], metric:'Renewal rate',
    intro:'Premium renewals rose from 90% to 95%. Basic rose from 50% to 55%. Each year, 120 subscriptions came due.',
    ask:'What happened to the overall rate?', guesses:['It rose','It stayed flat','It fell'], answer:2,
    share:'Premium share in Year 2', units:'Subscriptions', numerator:'Renewed', denominator:'Due',
    note:'Both plans gained five percentage points. The number of subscriptions due on each plan also changed.',
    source:example, links:[],
    method:'Count renewals among subscriptions due in each year. The plans contain different groups of subscriptions each year. Holding the first year’s weights gives 19/20 × 100 + 55/100 × 20 = 106 renewals per 120 due.'
  },
  apple:{
    title:'Apple’s margin expansion.', short:'Apple', type:'2024 Form 10-K',
    labels:['FY2023','FY2024'], metric:'Gross margin',
    intro:'Services gained sales share. Both lines earned higher margins. How much did each shift matter?',
    ask:'How much of the gain survives?', guesses:['Less than a quarter','About three fifths','Almost all of it'], answer:1,
    share:'Services share of FY2024 sales', units:'USD millions', numerator:'Gross profit', denominator:'Sales',
    note:'Keep the FY2023 split between Products and Services. Apply each line’s FY2024 gross margin.',
    source:'Apple Inc. · FY2024 Form 10-K, Item 7, Gross Margin and Consolidated Statements of Operations. Years ended September 30, 2023 and September 28, 2024.',
    links:[['Apple · 2024 Form 10-K',apple]],
    method:'Gross profit is net sales less cost of sales. Services sales rose from $85,200m to $96,169m while Products sales fell from $298,085m to $294,866m. Attribution is arithmetic. It cannot identify the reasons for price, cost or demand changes.'
  },
  amazon:{
    title:'Amazon’s operating leverage.', short:'Amazon', type:'2024 Form 10-K',
    labels:['FY2023','FY2024'], metric:'Operating margin',
    intro:'AWS grew faster than the rest of Amazon. International turned a $2,656m operating loss into a $3,792m profit.',
    ask:'How much does the gain shrink?', guesses:['Under 50 bp','About 200 bp','Over 400 bp'], answer:0,
    share:'AWS share of FY2024 sales', units:'USD millions', numerator:'Operating income', denominator:'Sales',
    note:'Hold AWS at its FY2023 sales share and split the rest in FY2024 proportions. One basis point (bp) is 0.01 percentage points.',
    source:'Amazon.com, Inc. · FY2024 Form 10-K, segment reconciliation and Note 1. Years ended December 31, 2023 and 2024.',
    links:[['Amazon · Segment reconciliation',amazon+'R34.htm'],['Amazon · 2024 Form 10-K, Note 1',amazon+'amzn-20241231.htm']],
    method:'Operating income deducts operating expenses beyond cost of sales. Apple’s gross margin stops at cost of sales. In 2024 Amazon extended estimated server life from five to six years, lowering depreciation and amortization by $3.2 billion, primarily affecting AWS. The figures include that change and exclude later estimates effective in 2025.'
  },
  berkeley:{
    title:'Berkeley, 1973.', short:'Berkeley admissions', type:'Historical data',
    labels:['Male','Female'], metric:'Admission rate',
    intro:'Across six graduate departments, 44.5% of male applicants and 30.4% of female applicants were admitted.',
    ask:'Who has the higher adjusted rate?', guesses:['Male applicants','Female applicants','The rates are equal'], answer:1,
    share:'Department A share for both groups', units:'1973 applicants', numerator:'Admitted', denominator:'Applicants',
    note:'Give both groups the same department mix, using all 4,526 applications to set the weights.',
    source:'R Core Team, UCBAdmissions. Six largest UC Berkeley graduate departments, 1973. Male and Female are the historical categories as recorded.',
    links:[['R · UCBAdmissions','https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/UCBAdmissions.html'],['Bickel, Hammel & O’Connell · Science (1975)','https://doi.org/10.1126/science.187.4175.398'],['Rdatasets · Counts','https://raw.githubusercontent.com/vincentarelbundock/Rdatasets/master/csv/datasets/UCBAdmissions.csv'],['Rdatasets · Reuse notes','https://vincentarelbundock.github.io/Rdatasets/#license']],
    method:'Applicants equal admits plus rejections. Divide each department’s applications across both groups by 4,526 to obtain a common weight. Selection into more competitive departments affects the combined rates. The within-department differences run in both directions. These totals cannot establish causality or settle individual discrimination.'
  }
};
