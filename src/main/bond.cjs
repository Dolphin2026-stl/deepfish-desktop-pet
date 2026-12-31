function changeBond(value,action) {
  const changes = new Map([["pat",2],["feed",5],["toy",3],["ciallo",1],["trip",-5],["dizzy",-10]]);
  return Math.max(0,Math.min(100,value+(changes.get(action)||0)));
}
module.exports={changeBond};
