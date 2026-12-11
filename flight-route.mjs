// The pursuit follows a visibility graph around expanded obstacle footprints.
const margin=.58;
function crosses(a,b,{left,right,front,back}){
 let low=0,high=1;
 for(const [from,to,min,max] of [[a.x,b.x,left,right],[a.z,b.z,front,back]]){
  const delta=to-from;
  if(Math.abs(delta)<1e-8){if(from<=min||from>=max)return false;continue}
  const a=(min-from)/delta,b=(max-from)/delta;
  low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
  if(high<=low+1e-7)return false;
 }
 return true;
}
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inside=(p,r)=>p.x>r.left&&p.x<r.right&&p.z>r.front&&p.z<r.back;
export function planFlight(start,end,obstacles,bounds){
 const boxes=obstacles.map(({min,max})=>({left:min.x-margin,right:max.x+margin,front:min.z-margin,back:max.z+margin}));
 const visible=(a,b)=>!boxes.some(box=>crosses(a,b,box));
 const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
 const goal={x:limit(end.x,bounds.left,bounds.right),z:limit(end.z,bounds.front,bounds.back)};
 // The target may be pressed against a wall. Use the closest point outside
 // the clearance envelope, then let the collider sweep handle the approach.
 for(const box of boxes)if(inside(goal,box)){
  const edges=[[goal.x-box.left,'x',box.left-.025],[box.right-goal.x,'x',box.right+.025],
   [goal.z-box.front,'z',box.front-.025],[box.back-goal.z,'z',box.back+.025]];
  edges.sort((a,b)=>a[0]-b[0]);goal[edges[0][1]]=edges[0][2];
 }
 if(visible(start,goal))return [goal];
 const points=[start,goal];
 for(const {left,right,front,back} of boxes){
  for(const x of [left-.045,right+.045])for(const z of [front-.045,back+.045]){
   const point={x,z};
   if(x>=bounds.left&&x<=bounds.right&&z>=bounds.front&&z<=bounds.back&&!boxes.some(box=>inside(point,box)))points.push(point);
  }
 }
 const cost=points.map(()=>Infinity),parent=points.map(()=>-1),settled=new Set();cost[0]=0;
 for(let pass=0;pass<points.length;pass++){
  let current=-1;
  for(let i=0;i<points.length;i++)if(!settled.has(i)&&cost[i]<Infinity&&(current<0||cost[i]<cost[current]))current=i;
  if(current<0||current===1)break;
  settled.add(current);
  for(let i=1;i<points.length;i++)if(!settled.has(i)&&visible(points[current],points[i])){
   const next=cost[current]+range(points[current],points[i]);
   if(next<cost[i]){cost[i]=next;parent[i]=current}
  }
 }
 if(parent[1]<0)return [];
 const route=[];for(let i=1;i>0;i=parent[i])route.unshift(points[i]);
 return route;
}

