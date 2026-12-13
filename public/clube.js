(()=>{"use strict";
const categories={
 infantis:{title:"Infantil",kicker:"",description:"Um cantinho de histórias para crianças, famílias e todos os que gostam de imaginar."},
 financas:{title:"Finanças",kicker:"",description:"Livros para aprender sobre poupança, organização financeira, negócios e novas possibilidades."},
 romances:{title:"Romance",kicker:"",description:"Um espaço para histórias de amor, relações, encontros e emoções."},
 ficcao:{title:"Ficção",kicker:"",description:"Entre em mundos imaginários com fantasia, aventura, mistério e ficção."}
};
const key=new URLSearchParams(location.search).get("categoria");
if(!key)return;
const item=categories[key];
if(!item)return;
document.title=item.title+" | Clube de Livros";
document.getElementById("clubCategoryPage").classList.add("club-page-"+key);
document.getElementById("clubHome").hidden=true;
document.getElementById("clubCategories").hidden=true;
document.getElementById("clubCategoryPage").hidden=false;
document.getElementById("categoryKicker").textContent=item.kicker;document.getElementById("categoryKicker").hidden=!item.kicker;
document.getElementById("categoryTitle").textContent=item.title;
document.getElementById("categoryDescription").textContent=item.description;
})();