function curve_extrude_5_outline_fn(){
    return new CSG.Path2D.arc({"center":[38.5321745,-19.0612148],"radius":42.9890496,"startangle":147.9146331,"endangle":153.6791764}).appendPoint([20,0]).appendArc([17.8979492,3.7622398],{"radius":43.0296627,"clockwise":false,"large":false}).appendArc([15.7958985,6.6407562],{"radius":24.3483918,"clockwise":false,"large":false}).appendArc([13.4375,8.8183594],{"radius":12.6153311,"clockwise":false,"large":false}).appendArc([10,10],{"radius":6.0358589,"clockwise":false,"large":false}).appendArc([6.7167747,8.9220432],{"radius":5.9446939,"clockwise":false,"large":false}).appendArc([4.3209076,6.774791],{"radius":12.1181875,"clockwise":false,"large":false}).appendArc([2.109375,3.7738037],{"radius":23.9173038,"clockwise":false,"large":false}).close().innerToCAG()
.extrude({ offset: [0, 0, 5] });
}


function scurve_extrude_2_outline_fn(){
    return new CSG.Path2D.arc({"center":[0,12.5],"radius":12.5,"startangle":270,"endangle":323.1301024}).appendArc([20,10],{"radius":12.5,"clockwise":true,"large":false}).appendPoint([0,0]).close().innerToCAG()
.extrude({ offset: [0, 0, 2] });
}




                function combo_case_fn() {
                    

                // creating part 0 of case combo
                let combo__part_0 = curve_extrude_5_outline_fn();

                // make sure that rotations are relative
                let combo__part_0_bounds = combo__part_0.getBounds();
                let combo__part_0_x = combo__part_0_bounds[0].x + (combo__part_0_bounds[1].x - combo__part_0_bounds[0].x) / 2
                let combo__part_0_y = combo__part_0_bounds[0].y + (combo__part_0_bounds[1].y - combo__part_0_bounds[0].y) / 2
                combo__part_0 = translate([-combo__part_0_x, -combo__part_0_y, 0], combo__part_0);
                combo__part_0 = rotate([0,0,0], combo__part_0);
                combo__part_0 = translate([combo__part_0_x, combo__part_0_y, 0], combo__part_0);

                combo__part_0 = translate([0,0,0], combo__part_0);
                let result = combo__part_0;
                
            

                // creating part 1 of case combo
                let combo__part_1 = scurve_extrude_2_outline_fn();

                // make sure that rotations are relative
                let combo__part_1_bounds = combo__part_1.getBounds();
                let combo__part_1_x = combo__part_1_bounds[0].x + (combo__part_1_bounds[1].x - combo__part_1_bounds[0].x) / 2
                let combo__part_1_y = combo__part_1_bounds[0].y + (combo__part_1_bounds[1].y - combo__part_1_bounds[0].y) / 2
                combo__part_1 = translate([-combo__part_1_x, -combo__part_1_y, 0], combo__part_1);
                combo__part_1 = rotate([0,0,0], combo__part_1);
                combo__part_1 = translate([combo__part_1_x, combo__part_1_y, 0], combo__part_1);

                combo__part_1 = translate([0,0,3], combo__part_1);
                result = result.subtract(combo__part_1);
                
            
                    return result;
                }
            
            
        
            function main() {
                return combo_case_fn();
            }

        