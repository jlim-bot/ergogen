function plate_extrude_1_2_outline_fn(){
    return new CSG.Path2D([[-19.5559247,10.5308266],[-26.7790087,61.9257394]]).appendArc([-16.565869,75.4790334],{"radius":12,"clockwise":true,"large":false}).appendPoint([11.0204189,79.3560333]).appendPoint([15.8524015,88.0955568]).appendArc([25.3082888,94.2435925],{"radius":12,"clockwise":true,"large":false}).appendPoint([39.9692032,95.5262564]).appendArc([40.1877764,95.5433685],{"radius":12,"clockwise":true,"large":false}).appendPoint([49.7611108,96.2049411]).appendArc([49.7855991,96.2066031],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.1133144,97.2280479]).appendArc([70.304211,96.421595],{"radius":12,"clockwise":true,"large":false}).appendPoint([77.9612605,93.4093858]).appendPoint([112.999954,92.7977831]).appendPoint([111.7625784,21.9085815]).appendPoint([145.2206194,0.709909]).appendArc([142.9694101,-4.5277673],{"radius":12,"clockwise":true,"large":false}).appendPoint([134.9300091,-15.1964127]).appendArc([119.2067412,-18.2850543],{"radius":12,"clockwise":true,"large":false}).appendPoint([104.7703044,-9.6884562]).appendPoint([87.3584456,-4.2787414]).appendPoint([72.7503321,-0.9061926]).appendArc([68.1309618,1.2764944],{"radius":12,"clockwise":true,"large":false}).appendArc([68.1298414,1.2773567],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.5594307,3.2555653]).appendPoint([53.5620298,2.8366069]).appendPoint([48.067348,2.4277884]).appendPoint([33.0316548,1.1123357]).appendArc([25.8797516,2.7363117],{"radius":12,"clockwise":true,"large":false}).appendPoint([23.0611311,4.4023323]).appendPoint([-6.0026307,0.317687]).appendArc([-19.5559247,10.5308267],{"radius":12,"clockwise":true,"large":false}).close().innerToCAG()
.subtract(
    CAG.circle({"center":[26.803045,8.393759],"radius":2})
.union(
    CAG.circle({"center":[70.2317189,6.7741069],"radius":2})
).union(
    CAG.circle({"center":[108.6166185,-5.9999395],"radius":2})
).union(
    CAG.circle({"center":[139.5061119,-0.9816825],"radius":2})
).union(
    CAG.circle({"center":[108.0151835,87.9840462],"radius":2})
).union(
    CAG.circle({"center":[72.0650653,90.5158013],"radius":2})
).union(
    CAG.circle({"center":[17.7244666,81.4442943],"radius":2})
).union(
    CAG.circle({"center":[-21.5230932,59.7359101],"radius":2})
).union(
    CAG.circle({"center":[-14.828867,12.104016],"radius":2})
).union(
    new CSG.Path2D([[95.8779883,6.6707866],[108.3850357,0.8386546]]).appendPoint([114.2171677,13.345702]).appendPoint([101.7101203,19.177834]).appendPoint([95.8779883,6.6707866]).close().innerToCAG()
).union(
    new CSG.Path2D([[30.7693951,31.0791998],[44.5168819,32.281949]]).appendPoint([43.3141327,46.0294358]).appendPoint([29.5666459,44.8266866]).appendPoint([30.7693951,31.0791998]).close().innerToCAG()
).union(
    new CSG.Path2D([[32.429712,12.1016908],[46.1771988,13.30444]]).appendPoint([44.9744496,27.0519268]).appendPoint([31.2269628,25.8491776]).appendPoint([32.429712,12.1016908]).close().innerToCAG()
).union(
    new CSG.Path2D([[29.1090782,50.0567088],[42.856565,51.259458]]).appendPoint([41.6538158,65.0069448]).appendPoint([27.906329,63.8041956]).appendPoint([29.1090782,50.0567088]).close().innerToCAG()
).union(
    new CSG.Path2D([[27.4487613,69.0342178],[41.1962481,70.236967]]).appendPoint([39.9934989,83.9844538]).appendPoint([26.2460121,82.7817046]).appendPoint([27.4487613,69.0342178]).close().innerToCAG()
).union(
    new CSG.Path2D([[52.6337031,52.4344225],[66.4252965,52.9160355]]).appendPoint([65.9436835,66.7076289]).appendPoint([52.1520901,66.2260159]).appendPoint([52.6337031,52.4344225]).close().innerToCAG()
).union(
    new CSG.Path2D([[53.2985385,33.3960272],[67.0901319,33.8776402]]).appendPoint([66.6085189,47.6692336]).appendPoint([52.8169255,47.1876206]).appendPoint([53.2985385,33.3960272]).close().innerToCAG()
).union(
    new CSG.Path2D([[53.9633739,14.3576319],[67.7549673,14.8392449]]).appendPoint([67.2733543,28.6308383]).appendPoint([53.4817609,28.1492253]).appendPoint([53.9633739,14.3576319]).close().innerToCAG()
).union(
    new CSG.Path2D([[51.9688677,71.4728178],[65.7604611,71.9544308]]).appendPoint([65.2788481,85.7460242]).appendPoint([51.4872547,85.2644112]).appendPoint([51.9688677,71.4728178]).close().innerToCAG()
).union(
    new CSG.Path2D([[75.7745873,9.6849482],[89.2208942,6.5806237]]).appendPoint([92.3252187,20.0269306]).appendPoint([78.8789118,23.1312551]).appendPoint([75.7745873,9.6849482]).close().innerToCAG()
).union(
    new CSG.Path2D([[95.4023199,47.2479667],[109.2002181,47.0071235]]).appendPoint([109.4410613,60.8050217]).appendPoint([95.6431631,61.0458649]).appendPoint([95.4023199,47.2479667]).close().innerToCAG()
).union(
    new CSG.Path2D([[95.0698516,28.2008681],[108.8677498,27.9600249]]).appendPoint([109.108593,41.7579231]).appendPoint([95.3106948,41.9987663]).appendPoint([95.0698516,28.2008681]).close().innerToCAG()
).union(
    new CSG.Path2D([[76.3901262,49.5801304],[90.1880244,49.3392872]]).appendPoint([90.4288676,63.1371854]).appendPoint([76.6309694,63.3780286]).appendPoint([76.3901262,49.5801304]).close().innerToCAG()
).union(
    new CSG.Path2D([[76.0576579,30.5330318],[89.8555561,30.2921886]]).appendPoint([90.0963993,44.0900868]).appendPoint([76.2985011,44.33093]).appendPoint([76.0576579,30.5330318]).close().innerToCAG()
).union(
    new CSG.Path2D([[95.7347882,66.2950653],[109.5326864,66.0542221]]).appendPoint([109.7735296,79.8521203]).appendPoint([95.9756314,80.0929635]).appendPoint([95.7347882,66.2950653]).close().innerToCAG()
).union(
    new CSG.Path2D([[76.7225945,68.627229],[90.5204927,68.3863858]]).appendPoint([90.7613359,82.184284]).appendPoint([76.9634377,82.4251272]).appendPoint([76.7225945,68.627229]).close().innerToCAG()
).union(
    new CSG.Path2D([[114.6462214,-0.9052327],[125.6673915,-9.21028]]).appendPoint([133.9724388,1.8108901]).appendPoint([122.9512687,10.1159374]).appendPoint([114.6462214,-0.9052327]).close().innerToCAG()
).union(
    new CSG.Path2D([[7.41121,34.567853],[21.0769094,36.4884418]]).appendPoint([19.1563206,50.1541412]).appendPoint([5.4906212,48.2335524]).appendPoint([7.41121,34.567853]).close().innerToCAG()
).union(
    new CSG.Path2D([[-11.1750505,29.9360693],[2.4906489,31.8566581]]).appendPoint([0.5700601,45.5223575]).appendPoint([-13.0956393,43.6017687]).appendPoint([-11.1750505,29.9360693]).close().innerToCAG()
).union(
    new CSG.Path2D([[10.0624576,15.7032463],[23.728157,17.6238351]]).appendPoint([21.8075682,31.2895345]).appendPoint([8.1418688,29.3689457]).appendPoint([10.0624576,15.7032463]).close().innerToCAG()
).union(
    new CSG.Path2D([[-13.8262981,48.800676],[-0.1605987,50.7212648]]).appendPoint([-2.0811875,64.3869642]).appendPoint([-15.7468869,62.4663754]).appendPoint([-13.8262981,48.800676]).close().innerToCAG()
).union(
    new CSG.Path2D([[-8.5238029,11.0714626],[5.1418965,12.9920514]]).appendPoint([3.2213077,26.6577508]).appendPoint([-10.4443917,24.737162]).appendPoint([-8.5238029,11.0714626]).close().innerToCAG()
).union(
    new CSG.Path2D([[4.7599624,53.4324597],[18.4256618,55.3530485]]).appendPoint([16.505073,69.0187479]).appendPoint([2.8393736,67.0981591]).appendPoint([4.7599624,53.4324597]).close().innerToCAG()
)).extrude({ offset: [0, 0, 1.2] });
}


function _plate_bulk_extrude_3_outline_fn(){
    return new CSG.Path2D([[-19.5559247,10.5308266],[-26.7790087,61.9257394]]).appendArc([-16.565869,75.4790334],{"radius":12,"clockwise":true,"large":false}).appendPoint([11.0204189,79.3560333]).appendPoint([15.8524015,88.0955568]).appendArc([25.3082888,94.2435925],{"radius":12,"clockwise":true,"large":false}).appendPoint([39.9692032,95.5262564]).appendArc([40.1877764,95.5433685],{"radius":12,"clockwise":true,"large":false}).appendPoint([49.7611108,96.2049411]).appendArc([49.7855991,96.2066031],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.1133144,97.2280479]).appendArc([70.304211,96.421595],{"radius":12,"clockwise":true,"large":false}).appendPoint([77.9612605,93.4093858]).appendPoint([112.999954,92.7977831]).appendPoint([111.7625784,21.9085815]).appendPoint([145.2206194,0.709909]).appendArc([142.9694101,-4.5277673],{"radius":12,"clockwise":true,"large":false}).appendPoint([134.9300091,-15.1964127]).appendArc([119.2067412,-18.2850543],{"radius":12,"clockwise":true,"large":false}).appendPoint([104.7703044,-9.6884562]).appendPoint([87.3584456,-4.2787414]).appendPoint([72.7503321,-0.9061926]).appendArc([68.1309618,1.2764944],{"radius":12,"clockwise":true,"large":false}).appendArc([68.1298414,1.2773567],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.5594307,3.2555653]).appendPoint([53.5620298,2.8366069]).appendPoint([48.067348,2.4277884]).appendPoint([33.0316548,1.1123357]).appendArc([25.8797516,2.7363117],{"radius":12,"clockwise":true,"large":false}).appendPoint([23.0611311,4.4023323]).appendPoint([-6.0026307,0.317687]).appendArc([-19.5559247,10.5308267],{"radius":12,"clockwise":true,"large":false}).close().innerToCAG()
.subtract(
    CAG.circle({"center":[26.803045,8.393759],"radius":2})
.union(
    CAG.circle({"center":[70.2317189,6.7741069],"radius":2})
).union(
    CAG.circle({"center":[108.6166185,-5.9999395],"radius":2})
).union(
    CAG.circle({"center":[139.5061119,-0.9816825],"radius":2})
).union(
    CAG.circle({"center":[108.0151835,87.9840462],"radius":2})
).union(
    CAG.circle({"center":[72.0650653,90.5158013],"radius":2})
).union(
    CAG.circle({"center":[17.7244666,81.4442943],"radius":2})
).union(
    CAG.circle({"center":[-21.5230932,59.7359101],"radius":2})
).union(
    CAG.circle({"center":[-14.828867,12.104016],"radius":2})
).union(
    new CSG.Path2D([[53.3846791,13.7370577],[68.3755415,14.2605501]]).appendPoint([67.8520491,29.2514125]).appendPoint([52.8611867,28.7279201]).appendPoint([53.3846791,13.7370577]).close().innerToCAG()
).union(
    new CSG.Path2D([[51.3901729,70.8522436],[66.3810353,71.375736]]).appendPoint([65.8575429,86.3665984]).appendPoint([50.8666805,85.843106]).appendPoint([51.3901729,70.8522436]).close().innerToCAG()
).union(
    new CSG.Path2D([[52.0550083,51.8138483],[67.0458707,52.3373407]]).appendPoint([66.5223783,67.3282031]).appendPoint([51.5315159,66.8047107]).appendPoint([52.0550083,51.8138483]).close().innerToCAG()
).union(
    new CSG.Path2D([[52.7198437,32.775453],[67.7107061,33.2989454]]).appendPoint([67.1872137,48.2898078]).appendPoint([52.1963513,47.7663154]).appendPoint([52.7198437,32.775453]).close().innerToCAG()
).union(
    new CSG.Path2D([[113.8059511,-1.023325],[125.7854838,-10.0505503]]).appendPoint([134.8127091,1.9289824]).appendPoint([122.8331764,10.9562077]).appendPoint([113.8059511,-1.023325]).close().innerToCAG()
).union(
    new CSG.Path2D([[75.0549946,9.2352968],[89.6705456,5.861031]]).appendPoint([93.0448114,20.476582]).appendPoint([78.4292604,23.8508478]).appendPoint([75.0549946,9.2352968]).close().innerToCAG()
).union(
    new CSG.Path2D([[26.9033379,68.3842075],[41.8462584,69.6915436]]).appendPoint([40.5389223,84.6344641]).appendPoint([25.5960018,83.327128]).appendPoint([26.9033379,68.3842075]).close().innerToCAG()
).union(
    new CSG.Path2D([[28.5636548,49.4066985],[43.5065753,50.7140346]]).appendPoint([42.1992392,65.6569551]).appendPoint([27.2563187,64.349619]).appendPoint([28.5636548,49.4066985]).close().innerToCAG()
).union(
    new CSG.Path2D([[30.2239717,30.4291895],[45.1668922,31.7365256]]).appendPoint([43.8595561,46.6794461]).appendPoint([28.9166356,45.37211]).appendPoint([30.2239717,30.4291895]).close().innerToCAG()
).union(
    new CSG.Path2D([[31.8842886,11.4516805],[46.8272091,12.7590166]]).appendPoint([45.519873,27.7019371]).appendPoint([30.5769525,26.394601]).appendPoint([31.8842886,11.4516805]).close().innerToCAG()
).union(
    new CSG.Path2D([[95.0806326,6.3805729],[108.6752494,0.0412989]]).appendPoint([115.0145234,13.6359157]).appendPoint([101.4199066,19.9751897]).appendPoint([95.0806326,6.3805729]).close().innerToCAG()
).union(
    new CSG.Path2D([[-14.3369551,48.1230113],[0.517066,50.2106078]]).appendPoint([-1.5705305,65.0646289]).appendPoint([-16.4245516,62.9770324]).appendPoint([-14.3369551,48.1230113]).close().innerToCAG()
).union(
    new CSG.Path2D([[4.2493054,52.754795],[19.1033265,54.8423915]]).appendPoint([17.01573,69.6964126]).appendPoint([2.1617089,67.6088161]).appendPoint([4.2493054,52.754795]).close().innerToCAG()
).union(
    new CSG.Path2D([[9.5518006,15.0255816],[24.4058217,17.1131781]]).appendPoint([22.3182252,31.9671992]).appendPoint([7.4642041,29.8796027]).appendPoint([9.5518006,15.0255816]).close().innerToCAG()
).union(
    new CSG.Path2D([[-9.0344599,10.3937979],[5.8195612,12.4813944]]).appendPoint([3.7319647,27.3354155]).appendPoint([-11.1220564,25.247819]).appendPoint([-9.0344599,10.3937979]).close().innerToCAG()
).union(
    new CSG.Path2D([[6.900553,33.8901883],[21.7545741,35.9777848]]).appendPoint([19.6669776,50.8318059]).appendPoint([4.8129565,48.7442094]).appendPoint([6.900553,33.8901883]).close().innerToCAG()
).union(
    new CSG.Path2D([[-11.6857075,29.2584046],[3.1683136,31.3460011]]).appendPoint([1.0807171,46.2000222]).appendPoint([-13.773304,44.1124257]).appendPoint([-11.6857075,29.2584046]).close().innerToCAG()
).union(
    new CSG.Path2D([[95.1244081,65.7056281],[110.1221236,65.443842]]).appendPoint([110.3839097,80.4415575]).appendPoint([95.3861942,80.7033436]).appendPoint([95.1244081,65.7056281]).close().innerToCAG()
).union(
    new CSG.Path2D([[94.7919398,46.6585295],[109.7896553,46.3967434]]).appendPoint([110.0514414,61.3944589]).appendPoint([95.0537259,61.656245]).appendPoint([94.7919398,46.6585295]).close().innerToCAG()
).union(
    new CSG.Path2D([[76.1122144,68.0377918],[91.1099299,67.7760057]]).appendPoint([91.371716,82.7737212]).appendPoint([76.3740005,83.0355073]).appendPoint([76.1122144,68.0377918]).close().innerToCAG()
).union(
    new CSG.Path2D([[75.7797461,48.9906932],[90.7774616,48.7289071]]).appendPoint([91.0392477,63.7266226]).appendPoint([76.0415322,63.9884087]).appendPoint([75.7797461,48.9906932]).close().innerToCAG()
).union(
    new CSG.Path2D([[75.4472778,29.9435946],[90.4449933,29.6818085]]).appendPoint([90.7067794,44.679524]).appendPoint([75.7090639,44.9413101]).appendPoint([75.4472778,29.9435946]).close().innerToCAG()
).union(
    new CSG.Path2D([[94.4594715,27.6114309],[109.457187,27.3496448]]).appendPoint([109.7189731,42.3473603]).appendPoint([94.7212576,42.6091464]).appendPoint([94.4594715,27.6114309]).close().innerToCAG()
)).extrude({ offset: [0, 0, 3] });
}


function _lip_extrude_1_5_outline_fn(){
    return new CSG.Path2D([[-19.5559247,10.5308266],[-26.7790087,61.9257394]]).appendArc([-16.565869,75.4790334],{"radius":12,"clockwise":true,"large":false}).appendPoint([11.0204189,79.3560333]).appendPoint([15.8524015,88.0955568]).appendArc([25.3082888,94.2435925],{"radius":12,"clockwise":true,"large":false}).appendPoint([39.9692032,95.5262564]).appendArc([40.1877764,95.5433685],{"radius":12,"clockwise":true,"large":false}).appendPoint([49.7611108,96.2049411]).appendArc([49.7855991,96.2066031],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.1133144,97.2280479]).appendArc([70.304211,96.421595],{"radius":12,"clockwise":true,"large":false}).appendPoint([77.9612605,93.4093858]).appendPoint([112.999954,92.7977831]).appendPoint([112.9650492,90.7980877]).appendPoint([77.9263557,91.4096904]).appendArc([77.2290962,91.5482206],{"radius":2,"clockwise":true,"large":false}).appendPoint([69.5720463,94.56043]).appendArc([65.2462995,95.232474],{"radius":10,"clockwise":false,"large":false}).appendPoint([49.9234816,94.2113617]).appendArc([49.9185841,94.2110293],{"radius":2,"clockwise":true,"large":false}).appendArc([49.8989934,94.2096996],{"radius":8,"clockwise":false,"large":false}).appendPoint([40.32629,93.5481708]).appendArc([40.143515,93.5338669],{"radius":10,"clockwise":false,"large":false}).appendPoint([25.4825999,92.2512032]).appendArc([17.6029735,87.1283452],{"radius":10,"clockwise":false,"large":false}).appendPoint([12.7707115,78.3883165]).appendArc([11.2987651,77.3754972],{"radius":2,"clockwise":true,"large":false}).appendPoint([-16.2868965,73.4985854]).appendArc([-24.7984726,62.2040856],{"radius":10,"clockwise":false,"large":false}).appendPoint([-17.5754767,10.8097992]).appendArc([-6.2809769,2.2982231],{"radius":10,"clockwise":false,"large":false}).appendPoint([22.7827849,6.3828684]).appendArc([24.0788035,6.1240589],{"radius":2,"clockwise":true,"large":false}).appendPoint([26.8974241,4.4580383]).appendArc([32.8573428,3.1047251],{"radius":10,"clockwise":false,"large":false}).appendPoint([47.8930365,4.4201778]).appendArc([47.918953,4.4222756],{"radius":2,"clockwise":true,"large":false}).appendPoint([53.4136348,4.831094]).appendArc([53.4922309,4.8353885],{"radius":2,"clockwise":true,"large":false}).appendPoint([65.4896317,5.254347]).appendArc([66.7792278,4.8405243],{"radius":2,"clockwise":true,"large":false}).appendPoint([69.3496385,2.8623157]).appendArc([73.2002339,1.0425475],{"radius":10,"clockwise":false,"large":false}).appendPoint([87.8083477,-2.3300013]).appendArc([87.9518478,-2.3688006],{"radius":2,"clockwise":true,"large":false}).appendPoint([105.3637066,-7.7785154]).appendArc([105.793578,-7.9700526],{"radius":2,"clockwise":true,"large":false}).appendPoint([120.2300148,-16.5666506]).appendArc([133.3327382,-13.9927825],{"radius":10,"clockwise":false,"large":false}).appendPoint([141.372139,-3.3241374]).appendArc([143.353636,1.8928107],{"radius":10,"clockwise":false,"large":false}).appendPoint([145.2206194,0.709909]).appendArc([142.9694101,-4.5277673],{"radius":12,"clockwise":true,"large":false}).appendPoint([134.9300091,-15.1964127]).appendArc([119.2067412,-18.2850543],{"radius":12,"clockwise":true,"large":false}).appendPoint([104.7703044,-9.6884562]).appendPoint([87.3584456,-4.2787414]).appendPoint([72.7503321,-0.9061926]).appendArc([68.1309618,1.2764944],{"radius":12,"clockwise":true,"large":false}).appendArc([68.1298414,1.2773567],{"radius":10,"clockwise":true,"large":false}).appendPoint([65.5594307,3.2555653]).appendPoint([53.5620298,2.8366069]).appendPoint([48.067348,2.4277884]).appendPoint([33.0316548,1.1123357]).appendArc([25.8797516,2.7363117],{"radius":12,"clockwise":true,"large":false}).appendPoint([23.0611311,4.4023323]).appendPoint([-6.0026307,0.317687]).appendArc([-19.5559247,10.5308267],{"radius":12,"clockwise":true,"large":false}).close().innerToCAG()
.extrude({ offset: [0, 0, 1.5] });
}




                function plate_case_fn() {
                    

                // creating part 0 of case plate
                let plate__part_0 = plate_extrude_1_2_outline_fn();

                // make sure that rotations are relative
                let plate__part_0_bounds = plate__part_0.getBounds();
                let plate__part_0_x = plate__part_0_bounds[0].x + (plate__part_0_bounds[1].x - plate__part_0_bounds[0].x) / 2
                let plate__part_0_y = plate__part_0_bounds[0].y + (plate__part_0_bounds[1].y - plate__part_0_bounds[0].y) / 2
                plate__part_0 = translate([-plate__part_0_x, -plate__part_0_y, 0], plate__part_0);
                plate__part_0 = rotate([0,0,0], plate__part_0);
                plate__part_0 = translate([plate__part_0_x, plate__part_0_y, 0], plate__part_0);

                plate__part_0 = translate([0,0,1.8], plate__part_0);
                let result = plate__part_0;
                
            

                // creating part 1 of case plate
                let plate__part_1 = _plate_bulk_extrude_3_outline_fn();

                // make sure that rotations are relative
                let plate__part_1_bounds = plate__part_1.getBounds();
                let plate__part_1_x = plate__part_1_bounds[0].x + (plate__part_1_bounds[1].x - plate__part_1_bounds[0].x) / 2
                let plate__part_1_y = plate__part_1_bounds[0].y + (plate__part_1_bounds[1].y - plate__part_1_bounds[0].y) / 2
                plate__part_1 = translate([-plate__part_1_x, -plate__part_1_y, 0], plate__part_1);
                plate__part_1 = rotate([0,0,0], plate__part_1);
                plate__part_1 = translate([plate__part_1_x, plate__part_1_y, 0], plate__part_1);

                plate__part_1 = translate([0,0,0], plate__part_1);
                result = result.union(plate__part_1);
                
            

                // creating part 2 of case plate
                let plate__part_2 = _lip_extrude_1_5_outline_fn();

                // make sure that rotations are relative
                let plate__part_2_bounds = plate__part_2.getBounds();
                let plate__part_2_x = plate__part_2_bounds[0].x + (plate__part_2_bounds[1].x - plate__part_2_bounds[0].x) / 2
                let plate__part_2_y = plate__part_2_bounds[0].y + (plate__part_2_bounds[1].y - plate__part_2_bounds[0].y) / 2
                plate__part_2 = translate([-plate__part_2_x, -plate__part_2_y, 0], plate__part_2);
                plate__part_2 = rotate([0,0,0], plate__part_2);
                plate__part_2 = translate([plate__part_2_x, plate__part_2_y, 0], plate__part_2);

                plate__part_2 = translate([0,0,0], plate__part_2);
                result = result.subtract(plate__part_2);
                
            
                    return result;
                }
            
            
        
            function main() {
                return plate_case_fn();
            }

        