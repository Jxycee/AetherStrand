import fs from 'node:fs';
import {epipolarDistance} from '../../tools/v2-diagnostics/guideStrokeEpipolar';
const p=JSON.parse(fs.readFileSync('work/guide-fit/quiff-inspection-01/cameras-and-guides.json','utf8'));
const front=p.views.find((v:any)=>v.view==='front').camera,side=p.views.find((v:any)=>v.view==='side').camera;
const pairs=[[[405,81],[478,105]],[[425,88],[488,126]],[[371,75],[475,118]],[[300,170],[439,180]],[[330,170],[450,179]],[[366,107],[477,143]]];
console.log(JSON.stringify(pairs.map(([a,b])=>({front:a,side:b,...epipolarDistance(front,a as any,side,b as any)})),null,2));
