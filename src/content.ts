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
    method:'Line 2 accounts for half of sales at both companies. It supplies $25 of A’s $30 profit, but only $17.50 of B’s. Shift $10 to Line 1 and A gives up $5 to earn $1. B gives up $3.50 to earn $2.50. The example assumes constant line margins and no capacity limits.'
  },
  renewals:{
    title:'Better everywhere, worse overall.', short:'Subscription renewals', type:'Fictional example',
    labels:['Year 1','Year 2'], metric:'Renewal rate',
    intro:'Premium’s renewal rate rose from 90% to 95%. Basic’s rose from 50% to 55%. Each year, 120 subscriptions came due.',
    ask:'What happened to the overall rate?', guesses:['It rose','It stayed flat','It fell'], answer:2,
    share:'Premium share in Year 2', units:'Subscriptions', numerator:'Renewed', denominator:'Due',
    note:'Both plans gained five percentage points. The number of subscriptions due on each plan also changed.',
    source:example, links:[],
    method:'At Year 1 volumes, Year 2 rates would produce 95 Premium renewals and 11 Basic renewals. That adds six to the original 100. Moving 80 subscriptions due from Premium to Basic at a 40-point rate gap costs 32 expected renewals. That leaves 74. This reversal is Simpson’s paradox.'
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
    method:'Services sales grew by $10,969m while Products sales fell by $3,219m. That put more than 100% of Apple’s net sales growth in Services. In FY2024, each $100 of Services sales earned $73.88 in gross profit, versus $37.18 for Products. Giving the higher-margin line more weight lifts the total even with both margins held still. The arithmetic cannot identify why prices, costs or demand changed.'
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
    method:'International’s operating margin crossed zero, from −2.02% to +2.65%. At roughly 23% of sales, that turnaround alone contributed 106 bp within the segment. North America added another 136 bp. Operating margin includes operating expenses beyond cost of sales, where Apple’s gross margin calculation stops. In 2024 Amazon extended estimated server life from five to six years, lowering depreciation and amortization by $3.2 billion, primarily affecting AWS. The figures include that change and exclude later estimates effective in 2025.'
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
    method:'Departments A and B admitted over 60% of each group. They received 1,385 of 2,691 male applications but only 133 of 1,835 female applications. The female rate was higher in A, B, D and F, and lower in C and E. Pooling gives each department the same weight for both groups, based on its share of all 4,526 applications. These counts cannot establish causality or settle individual discrimination.'
  }
};
