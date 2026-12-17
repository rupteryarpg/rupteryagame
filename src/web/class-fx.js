(function runtime(){
'use strict';
// Anão Guerreiro: compact frames from the user-provided Effect and FX Pixel / RPG Effect packs (unchanged).
const sheets={};for(const [name,n] of Object.entries({swirl:8,burst:8,flame:6})){const im=new Image();im.src=compactEffects[name];sheets[name]={im,n}}
// Pyromancer e Mago Arcano: 16-bit sheets, most drawn for Rupterya by code (vfx16/gen.py); f_boom, a_hit, a_blink and a_flash cut from the user's CC0 packs by Ansimuz (Magic Pack 9, Warped shooting fx), a_flash recolored. Hard pixels, 12 fps.
const PX={"f_orb":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQBAMAAABUyWQaAAAAElBMVEUAAAArDAfENRrueiL/yTz/9M8zZlU5AAAAAXRSTlMAQObYZgAAAKFJREFUeNqd0TEOwjAMheHfSSXaBcVi4hbt/Q9Bj1AmmKjHLMgMJkiVygBevjwPVizDX1UAEIAMokNf2TgtgJwOfaUDLbixcQHQI25k5KxD9Ypq2PLbDhXF3WS6Ku7WcjOBSlHwOWy52X3+/MUU79yayLjdOAHmPC0En8OWE6xuK+ybS6YWqq1134dlEKrf2fdGB2nFY+R4CVsO4yab/X6qF/pMbTMwL27fAAAAAElFTkSuQmCC","w":16,"h":16,"n":4},"f_blast":{"src":"data:image/webp;base64,UklGRi4EAABXRUJQVlA4TCEEAAAv/8AHEE+gFgAQJoA4tv8VxxRIIRWFAJgwM5jG1mGKJqVQ4lETSQpDh5EcrGEKI7hiKOc/AAATEwuJeLufEf/uzu5KNNB1ALhx7HD+YEYBC5Wknu1aopxK4VLtwDVUOuwsXEoCll9gQFc6XNjfJYdDhXeuI/oPwZHkuE0zWfr2DHe5lL9gbjmwqgNUBR9j/F2zh3NdARJ8xh8HZwWEWrBugvPzc4RwG6NQql6cIwrtBDRbBOjcBEDDEqnYybULbFGzCwmiSpJt8qnITK8gVwiRFWBW3sFtA1Glmomc4gOyUec0IVnFxC8logIy/oy1xqvejJFUFRSjWGfV6FrxiVnF1PulgoPMtI6FSyCqsGeOBIrgQxxijGAUo3btvXNUsPZiOCpYg9luCq71kRQj6DL6ljk2CpHTGBpl9vsY47J4yLr06N0mTVIHkk/MaAWVvUJwCRSZm4qMEJgjlDJ6DpwzUbA+/srMZaVZglWMT+mvrIRVAowKzgzeT5f6VtDzjD2HMJD2Ig4vu9ANEoyR2xCSDgdFnmUevhWgm+Axcb8poQQas1XAbcYT6ZUMOslnsqnIaF/GcRcUmMO4U4l9G0KXkWmgI/Pj/bcF6MiASUxLVneZDeh13anTvh2f33ddo4gKSceo0HNI6zCGAnvoOaTBsWQa/0hsCqwDnFWBGvjL+D6AyvPp9K7yknXsCmxifD6Ngb8qacM4Bh7kHeuPPYeH7Sa/UOZhe08ECKSF2s7G19Ppz0toJdyU75Y6uphBd2hEXXTDVxnrfK7LOW6/FSCRv08jpXpJJfdCAShG/9LBPggGUDgJnwoh8303SPaJVCdhSHlASXhZEDarjJ2g4B5w6UCSVSTFk/PJPk87pc7aUejooqzzMgggGe0zMvxg0Pkjty+7jr5dltyJsHIldzMZtIfPChplGKjQoTI3mPgv38kPY64zL/bhN17ecSvv72cEZqX0ARILpo4fipeoiR6DynMicPwbyjaQdYk6BMG9wBb7bP17+xC6wTuSp0IiL8Cy7AMT2fpM/YPUu8kHN1rbyz47btBIwjiOAmUjvlT6YM/c8aCcAxN/B2IBQAYLphqQGl3GryG8lLOBfV/sq0Zpw7IPTrRjKITAig6KzDyINiT8AhFlORYuOXChesy2yrwQUwjKubOXfe6LoagePERuO+ZYLCdiPPZDzDZxLm2iB2MBTck1LjN6pQ4hGQ0hlDMYFH0+cAIXsvP0yjmcjZLzMXrAYjkxKUkgXvOCh6jSFrMtFgshnIq8cvFKUVCHKK5DiuDEmKjCnQOx3Dcb+1xGRR2AfIhjbLRVsoeviPTrsImCutXMDYkxElTqIv2D0Z1CxSZYHZtU3XYgVa8DKRJBRVglqQQGK+skVX9Wv/HOMIIf4DfeBx9o/vfGx8/L/FYYAA==","w":32,"h":32,"n":8},"f_boom":{"src":"data:image/webp;base64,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","w":64,"h":64,"n":7},"f_pillar":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAAAgBAMAAAC2tmq2AAAAHlBMVEUAAAArDAc6MjNiWFd6GxCPg4DENRrueiL/yTz/9M9kQE1OAAAAAXRSTlMAQObYZgAAAj9JREFUeNrdVj1v01AUPcelJRJD7ouVVMCAAxIrycDGgsQPwAvMGbo3Az+AiYqFnT9RfgAS/wDExsiGEAK/gkQjATUDUfzOc+zaHfHka797zz3nfthAx4vLwBjdzZ+m005+O10B8GFV3a+uvb13+ZPv4pZ0BpBwv70HrbLtAgxs1YK2GrzH6nRzgld9bwaieS3Hk+VZUVZBy+ICEp1aG96JFWFQ76w3QClWuicRUqAIVeGD+30Bypcia8KFmJEo5es3fQGcMOCMu0LBJH+g8NiuUhMAH0vGuH50RRjthNGcAeDU9QEYZxIiPS5eCH4aWoVvHoUGAOZ6/quXQeOMedQPvOn7AIydTm5J50SBz69ijzsougNw7qLT+0fPDgJS2eCJRR7at+cxyIA/wXm6QwBzicjIo2GatwOkHDwX/o8I4J208YFOnh33KXJi2PvYvImQIiaUDHuvigw6Sl4ToMukBPUCMARg3MWDw7ZlCgIYh8+mv2oIIwsAJovWz2W+7aGW4Ef7oJW117pZtnibhrEYm3ABwJefuv0dEC43Y8zIhBfnlkTJ2eiGFPn7MojHhwBd3lqFWkfMZTcx/+aLEKDcz1s0YCy66fsUdLdMdtPu8N9krwHGxtvRT4KrNJrEATs0O9erKalEz6OMXXPAuCYzA0cyeBgKNhembWMAsRBGoc26hkaZzPGZAEw0wUm90cWebHtt4ReKGzqX1o3V3jFsHQIgg0WFmCbiSgNQ/UitF8fmwXn2Or9wXzsU+E+uvy4oeW/SJjU0AAAAAElFTkSuQmCC","w":32,"h":32,"n":6},"f_flame":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAQBAMAAAAblGfKAAAAFVBMVEUAAAArDAd6GxDENRrueiL/yTz/9M/0VR6xAAAAAXRSTlMAQObYZgAAARVJREFUeNqVkb1OAzEQhL+16BnfJSUShtCinHiCPAISzw0FPXmCUxzRxxS7d1xCGrZZj8f7M2P4jZUQYK8ODdbiMtIZsh1Anevbn/fcLM5jswq0D4cNxisVy8hSZIDV7oLW5Ur5qVQA22SAsc5EBrCs8wLrn2vwRUDbT8RqJ6B9D4IEFlbkh8PBHygDcJyIsq+AaVMgQV+i0e2Xb1Tkk9ZBpLuYdexEglFLUUBupwrY9sVv0nsFaDVEt888/xRAZ/ETzQYA205idKou+k0AVh+8o0KuWRLQ3Q8OS6suevBO0BUf5KO6ySQevVFhDwm6HNsr/BK+ijj5bt6wh2GytYaEXosJswmBTeZnkxtgggNn+Gr+Z/wA6MVGn8RgioUAAAAASUVORK5CYII=","w":16,"h":16,"n":6},"f_smoke":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAAAgAgMAAAA59p8WAAAADFBMVEUAAAA6MjNiWFePg4Dcb59AAAAAAXRSTlMAQObYZgAAAgZJREFUeNrl1DGO5EQYBeCveqsliHBL05xgAwISYpC2GvXkPVI3MaREe4Q9wgYghERAQLYjrSOSXtGFxDE4AbY0JlitxJQogvIAjWAZYir5Xb/9/N7/Xtnce4XDGov7A2JN/w3QEXb3AnS/1228F+DyAH5+N+d/kZRayXZw2w8hvBawXDUlIUWo2cVrGZa7mLDcTt0d4e4fAOt5xrTe0a3fX34A4anukfg3zx8MGVPou4jNO+kj8JByxtA1dJi3q30QmMLzz/Zw8aO/BHd51RK171qyx33Fd/nLNVaf8vUZIMw+docxIqR9401+gsv02HjOELvZjE8CYlmkVLDYsRf8moUGWB5m0dsOIaylRMdTSPEbm6BG1AbompT44CoiPsihQ3r0xAsEb7a8X5mHDpdNSvehDay8IeNtD7cTplcQ0sRbvUgM2wE2s62emJDXn/s4c7p5T64tsP0XFthf/Tm2MrU6TQwYjo/rcaQQ0uxSjHDi1AbTobRLws7UKfX7Qz2yoORylrBvb6F61vrLi2hSx5eHdM2CmG4L1OsRHL+aeij5eb47jJlc7CYiXvzS+vUEbn44NS3jbWs37lr1iJRhnGAaxwKrTWmM03V7UT/MH15ugFpzhlLzBDe17yGP9ewfMDy7O619u1H72oC57W/q7K9S/3B9gTJTNyUMrZa7YEot/t/rNwiTuvv0i/olAAAAAElFTkSuQmCC","w":32,"h":32,"n":6},"f_meteor":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAAAgBAMAAAAoDG0WAAAAG1BMVEUAAAArDAc9JBhuOyJ6GxDENRrueiL/yTz/9M9zgg+2AAAAAXRSTlMAQObYZgAAAc5JREFUeNrtlDFv01AQx3/PcdpueYaUjSYqQkJiKZgVqUgdWTzkA2Rh5xtlBqnJnsV8A0swICEV0wWEqWKBVCLFyjFUtu/chYoFJN728/3f3f/uPT/4v/6O5f6Ee8BwZ20Ew929teVuXHEAXDzqlIg7H+LI4EXsbQJ5G0VeCxh2+MRm4Jk3LfDz+eHoverx3t41/qy7+HE4+rJWDgD2VQ3JYN9bnhhPhAk2gWOiBN9wJFieJOYg+nXCAEBSD1Mt8PRVSUk93PEqoWcy1Q4cuB21w4F7MdU7cLQsb1p9D4DLmIgnd/N6MsUDIsKnWc0uJiI4aOKXMRGPD/J17UAWDvz9xNw2v/vS8K1O/IqDpmm3+t6vTRZ43KpsWBY2rvRBvQNhmdUl5DUIy0WiCgofMsvLMmkSyMxRqVNYdfgrjipvj+XVzFGRqxYYkFK1HmXA+bhlmdn4Sgak46rvCWsFFZT6KlRnmt31+BU3DkiRnhakiKItaTAyP9Q5H49UgsIxLt2mqVF8gjI0vM0MbynfbcrWQW4KwpZR55UQjjqs/0Y5jbPweN5GFx0+jcvQa75dhsdzmiFScMJGTel3uZ3b2cPNXL8aN2WwT8bN+Z9dvwCkx72Q+kF3GAAAAABJRU5ErkJggg==","w":32,"h":32,"n":4},"f_mark":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAAAYAgMAAADR3xrWAAAACVBMVEUAAADENRrueiL8sxhdAAAAAXRSTlMAQObYZgAAAYZJREFUeNq90zFu2zAUBuCPggwYnjRIu8cilyiP4EEEOvYoPorGwMmQIyiX6OzdGjQVBixEHSQ5StqueYP4k4/k+/W/n3xJVNId73fN9j5J6gXuml0DGUJkyTwcyR4nXCL8v8oBfLt/bOr37O4IWWO6I6QUV6zufKaIZKcJno4y+SHUVPFpzm8OM5gXNgXb3xP+uUeSImG5r0qp/qvSacEn1KGGKqKxqakOdpipqrjrtpeFIe+gK8goOrqcI9SX54o+uiIlnGW5ooUxZ8v3lvGVPcLYjm2kgM3YHqY+9Cu65wVcwUDPAIquyyG7tcumcFj/6iYuaHxZr2fvMJ+IgC0F+UwH+rIc5gN9hDDor7xGwnfOA2OIIS4EbiG+zAeGEsq+aN/oS8qB45jzXNWXpaCnJwuFuXHpY+PWVjl9BCGllOJiic/j5O37mJHGZy7tbdb3NosyvLx78Dp1XnP+bOO1vde2X9t7enBplv2h2TW7x7vtkvIfL+6CcZbv15G3H/OmFp2vjj+DfHMVVaRw+wAAAABJRU5ErkJggg==","w":48,"h":24,"n":4},"a_orb":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQBAMAAABUyWQaAAAAElBMVEUAAAALDy4zYNhPw/C57/////+G8HUVAAAAAXRSTlMAQObYZgAAAJdJREFUeNp10TEOwjAMQNHvtILVBi7AEXoE7j/0CKwsEI/ZzJAG2qrx8vSjKJIV+I+wHQEYVgfXc9lcuJ0KCIgSTs8RbDk4NiFqJkrPERMjwnsmMFGDndo6CaiAUmXpe+t0qStNv10rz9bpAx4wU+Vd9dYpyOEZp8rStB4oSvFceg4glHjRc4QcRH3y2NXvPXY97b4XPegvqTJrAd7qYiwAAAAASUVORK5CYII=","w":16,"h":16,"n":4},"a_hit":{"src":"data:image/webp;base64,UklGRg4DAABXRUJQVlA4TAIDAAAv38AHEC9AkG0zf53B7DbXIBIgIbLVw16xSSZtE/8ua2Lv5j+A/wkbdjKQY1tb2EYfRvQ/zplexpNekZxec4J6Mkfsfy/i4wfZXkBE/x1KtlI3h7TU+ggYRfILeBPJh+h2xN0lvJUsh2ikHA/JTrODqgbFDvf6TzhkUdjitNyXuLeMG97o5z34Q5QrlwmcgTUzrpRUcS9BVKZrMUR8sPyUYnGdnpwjO8i114tRtWFD/Mz/WdJFdlR1mVm1heyezUiMrAkBbqVvorYX9suxxlB3ANJzhp6Wxba4UnPW4tkImQuWaPgSW74lnK+6hzC3LAnUnOsNOWxYfRIzs9crqU/SGX31/tZQJYzIBYWLoGa0SH95YlAVU+k3YKv/SF3+iWlrf4iucowZN621qYydkR7k/aiDPZfdqT64VtEISpgyum6oFJcl/gk8g1UfAbPM0CtSfU+4fgT4CsF6r+qGkn+PZfn55fKVTPGeN4r9tmMIF9xDVbGxNzmfWSZSrUtRta7k9r0cslf4YkrFzW40MaWKcdx92x3juu5iphAOZXoZb/8fhR9HeJiivRcPuVl+UKHeR6mQeJ2RCa5rQJHCRz8m6VzL+J4voxIqP4gtxp1Y0XenL/pCd6ENhCi7X8cqrP242rOTjL9NWANQuBelQQXmVBzrB9ioCbRucqA2QWkyzVWTbdOarL0n4kS6fyCsZSAdz92kZirTNDIpxqEMtHKT/sTEAGfjzGd1THBME2JG4i8LYnIJ28A5VIznDiMj5+OoXFEdS/CAL/iDgWI5NCInTtuwDqcSDJHec6Le+hkwlU2m1ImnGmasmo/zwUATkxNQOJM4nDoHhaNyDaCBTTsl5nkHXJ0OFlY9i3rmOX9tHVrKvMzVzpssK/LIqQxK8HluMhUM0KG8mNEWBv0YbIYVp47pXpiGesMr+4uDgtIQezNIpzfJtKfAl56HXvQ89ESa9LKuSzPPflgqrBn98nbvEffZAnFvTl9q2/FW70k/+nvSup95O3rX98AcXeuhDi4RAA==","w":32,"h":32,"n":7},"a_star":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAQBAMAAAAblGfKAAAAElBMVEUAAAALDy4zYNhPw/C57/////+G8HUVAAAAAXRSTlMAQObYZgAAAM1JREFUeNqtkrFSw0AMRJ8uKeiQrjt3DBWfwP/3lIQ/CDRIqSwaLgUuEsfxuOC60+zum9UI/vPpwqysCMU2Gm6Ees+gG0hlKVlXOpVLwR3CFWkPiAWAqJqDaKmGY5Ri9MBKtR6AqgY7oL4eE6jPA2NSa2tC/2nDk9kDIW1oECDDS/wZMj8Bcnz8CMh+0vcM8C99izHhpIcxAfox2QPdAegRDnSXbwcc+XWA6Q8RMZWOqVzMSs/m3WdrnUi3xsuAspTIQvLaaVwJ1oibrvUMK/VQG9y2KrwAAAAASUVORK5CYII=","w":16,"h":16,"n":6},"a_blink":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOAAAAAgCAYAAAALxXRVAAADOklEQVR42u1dwXHrIBSEzD9okiJ0tVKBj7+BFOFjVECKcAHy0a3kmAq+cnURntGNHBIysj5ieJj3ENLujCe2DCaWWXYfoCetgCLxaowZvz5prbfS/v54Na7jH29PIv/D38M/Z/vv52dy+xpduUzydZNjrSAJpuSTJOGYfJZwrmOc5Jsjmu89EHDF5JMk4Rz5pEhoyTYl2tzxpeMBXbosdJHvpcbwefuQtJ4ukrnUUMJ23lv2D7p0mh8kxv+nVh9bhkuFbPvDp1Ln5raNQ29MteNrP0ThPt6e9P54Nfvj1ZSihFDAO8g3NLWyfymjHof6Samgi3xKfR/jVsIQUnERjzLAUsqCgBHks8S7x3pwqF9MWcpnzpFvSsLU7VMVzSphDvtJrVM0AV+NMRydjXJSx2TkVMKOqSwFPvJRypSGmPAitM5DyeTrfjqbBAmnyjengtxKmAsUe5naisbYSsSAgvGQ6OzfDPF8hJS0n1w2lKJsa1RBELAktUhMxk6ozlIHgJh4jms5IjWilyFyTMP7flzO6XeKpbTki9kVsQb7yWFDYUFnOuTQ1DcdLof9lLKhnBZz6YixlLChTAT0EU2ChD5rIzkjCgBZLejQ1Kp5eVRKKdWrWlX9BTEdFBOQsKAAAGyUgEvZjAwAUEAA2GoMWPUX1av697kUWigdsGUF9K1t5V73apk+d80TTECBFtQSreovv51zLYvOIO3/OPT05Z2YOrCgiZSQEyetdbex9b4Y253SDVQ7mTpziLnAtpSLcotUrbm8KJoxH4nvOkCX+qUeoAxx0NEaO1FWa0Fzw7XnEx1uOTYU9nPlBOS0W/fEdpxxX5v5fFAsZUr7ae2kRB0QMLKTSeSjfD8/6xCCcdhP6nfkOh8hyrZG9eNMSVG0bbObryWzMttYsOovN/s9JWaDfTlBxwMTZ1Y0X14YmxmNKyta6KQKsqIJxoLSKdmnSjh+zj0zHPJduc9HtXOrnCUfJ0JsZWl5QbEVLZKEY/Jx2U5qfMcdC1tyWxKOH5Z8XANASOLdErNjY+awUOud694QSE0PC7p5nLTW7Q/pWiV7YxZfO7nukCQ545n6gnQoIJBECXF7srg5gC8WIhDRyfJLyQAAAABJRU5ErkJggg==","w":32,"h":32,"n":7},"a_nova":{"src":"data:image/webp;base64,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","w":64,"h":64,"n":8},"a_rift":{"src":"data:image/webp;base64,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","w":48,"h":48,"n":6},"a_flash":{"src":"data:image/webp;base64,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","w":64,"h":128,"n":10},"a_mark":{"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAAAYAgMAAADR3xrWAAAACVBMVEUAAAAeKngzYNhUnV91AAAAAXRSTlMAQObYZgAAAYZJREFUeNq90zFu2zAUBuCPggwYnjRIu8cilyiP4EEEOvYoPorGwMmQIyiX6OzdGjQVBixEHSQ5StqueYP4k4/k+/W/n3xJVNId73fN9j5J6gXuml0DGUJkyTwcyR4nXCL8v8oBfLt/bOr37O4IWWO6I6QUV6zufKaIZKcJno4y+SHUVPFpzm8OM5gXNgXb3xP+uUeSImG5r0qp/qvSacEn1KGGKqKxqakOdpipqrjrtpeFIe+gK8goOrqcI9SX54o+uiIlnGW5ooUxZ8v3lvGVPcLYjm2kgM3YHqY+9Cu65wVcwUDPAIquyyG7tcumcFj/6iYuaHxZr2fvMJ+IgC0F+UwH+rIc5gN9hDDor7xGwnfOA2OIIS4EbiG+zAeGEsq+aN/oS8qB45jzXNWXpaCnJwuFuXHpY+PWVjl9BCGllOJiic/j5O37mJHGZy7tbdb3NosyvLx78Dp1XnP+bOO1vde2X9t7enBplv2h2TW7x7vtkvIfL+6CcZbv15G3H/OmFp2vjj+DfHMVVaRw+wAAAABJRU5ErkJggg==","w":48,"h":24,"n":4}};
const px={};for(const [k,v] of Object.entries(PX)){const im=new Image();im.src=v.src;px[k]={im,w:v.w,h:v.h,n:v.n}}
const FPS=12,isCaster=id=>id==='mage'||id==='pyro'||id==='clerig',available=id=>isCaster(id)||id==='dwarf';
const F_SKILL={
 pyro:{name:'Meteoro',cost:50,cd:20,icon:'f_meteor',frame:1,color:'#ff8a3d',desc:'Marca o chão; após 0,8 s um meteoro cai: 320% do dano base em 1 SQM e chão em chamas por 3 s.'},
 mage:{name:'Fenda astral',cost:50,cd:20,icon:'a_rift',frame:0,color:'#7fb8ff',desc:'Abre uma fenda no alvo por 1,5 s que deixa os inimigos lentos e fecha com 260% do dano base em 1 SQM.'}
};
let effects=[],fx=[],zones=[];
const live=new Map();
const clock=()=>worldTime;
function add(kind,id,x,y,size,duration,delay=0,extra={}){if(effects.length>=100)effects.shift();effects.push({kind,id,x,y,size,duration,start:worldTime+delay,...extra})}

function aim(actor,m){const d=actor.facing||{dx:actor.flip?-1:1,dy:0};return m&&!m.dead?{x:m.x,y:m.y-17}:{x:actor.x+d.dx*64,y:actor.y+d.dy*64-17}}
function legacyFrame(c,kind,id,f,x,y,size){const a=sheets[kind];if(!a?.im.complete||!a.im.naturalWidth)return;c.save();c.imageSmoothingEnabled=false;if(id==='dwarf')c.filter='saturate(.45)';c.drawImage(a.im,Math.min(a.n-1,Math.max(0,f))*32,0,32,32,Math.round(x-size/2),Math.round(y-size/2),size,size);c.restore()}
// PVFX Foundry 1.4. All frames are read through the original pivots and frame indices.
function spriteFx(c,name,f,x,y,scale,angle=0){
 const a=OL.magic[name],im=OL.art[name],xy=a.xy[f];if(!xy||!im?.naturalWidth)return;
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);
 c.drawImage(im,xy[0],xy[1],a.w,a.h,-Math.round(a.ax*scale),-Math.round(a.ay*scale),Math.round(a.w*scale),Math.round(a.h*scale));c.restore()
}
function emit(sheet,x,y,scale=1,options={}){
 const a=OL.magic[sheet],duration=options.duration||a.n*a.ms/1000,start=clock()+(options.delay||0);
 if(fx.length>=120)fx.shift();
 fx.push({sheet,x,y,scale,duration,start,until:start+(options.life||duration),layer:options.floor?'floor':'air',...options})
}
function drawPx(c,e,now){
 if(now<e.start||now>=e.until||e.follow?.dead||(e.local&&e.follow!==p))return;
 const t=(now-e.start)/e.duration,f=Math.floor(t*OL.magic[e.sheet].n)%OL.magic[e.sheet].n;
 const follow=e.follow?.tracked||e.follow;
 if(follow?.hp<=0||(e.follow&&'tracked' in e.follow&&!e.follow.tracked))return;
 if(e.frenzy&&e.local&&!(p.vkFrenzy>now))return;
 const x=follow?(follow.rx??follow.x)+e.x:e.to?e.x+(e.to.x-e.x)*t:e.x;
 const y=follow?(follow.ry??follow.y)+e.y:e.to?e.y+(e.to.y-e.y)*t:e.y;
 if(e.shield){
  // Back shell and a narrow lip in front of the boots, both using the same pivot.
  c.save();
  const a=Math.min(1,(now-e.start)/.07,(e.until-now)/.16);
  c.globalAlpha*=a*(e.floor?.85:1);
  const line=Math.round(y)-3;
  c.beginPath();c.rect(Math.round(x)-60,e.floor?line-64:line,120,e.floor?64:18);c.clip();
  spriteFx(c,e.sheet,f,x,y,e.scale);c.restore()
 }else if(e.frenzy){
  c.save();c.globalAlpha*=Math.min(1,(now-e.start)/.065,(e.until-now)/.2);
  spriteFx(c,e.sheet,f,x,y,e.scale);c.restore()
 }else spriteFx(c,e.sheet,f,x,y,e.scale,e.angle)
}
function drawProjectile(c,s,id){
 const name=id==='clerig'?'holy-lance':id==='pyro'?'fireball-flight':'arcane-bolt-flight',a=OL.magic[name];
 spriteFx(c,name,Math.floor(s.life*1000/a.ms)%a.n,0,0,s.rpQ?1:.67)
}
function impact(id,x,y,big,delay=0,angle=0){
 if(id==='clerig')return emit('holy-hit',x,y,big?.95:.55,{duration:big?.62:.44,delay});
 emit(id==='pyro'?'fireball-impact':'arcane-bolt-impact',x,y,big?1.25:.8,{duration:big?.69:.48,delay,angle})
}
function castPx(key,actor,m,options={}){
 const id=actor.id;if(id==='clerig')return true;
 const fire=id==='pyro',x=options.origin?.x??actor.x,y=options.origin?.y??actor.y,t=aim(actor,m);
 if(key==='a'||key==='q'){
  if(actor!==p){
   const duration=Math.max(.08,Math.min(.6,Math.hypot(t.x-x,t.y-y+20)/340)),angle=Math.atan2(t.y-y+21,t.x-x);
   conjure(actor,key==='q');
   emit(fire?'fireball-flight':'arcane-bolt-flight',x,y-21,key==='q'?1:.67,{to:t,duration,angle});
   impact(id,t.x,t.y,key==='q',duration,angle)
  }
  return true
 }
 if(key==='e'){
  const dx=actor.x-x,dy=actor.y-y,angle=Math.atan2(dy,dx);
  if(dx||dy)emit(fire?'fire-dash':'blink-dash',x+dx/2,y+dy/2-(fire?5:19),.92,{duration:.44,angle});
  if(fire){
   emit('fire-pillar',x,y,.82,{duration:.72});
   emit('flame-ring',0,1,.74,{follow:actor,duration:1.2,floor:true})
  }else{
   emit('blink-out',x,y,1,{duration:.47});
   for(const floor of [true,false])emit('mana-shield',0,-2,1.28,{shield:true,floor,duration:1.2,follow:actor,local:actor===p})
  }
  return true
 }
 if(key==='r'){
  if(fire){
   emit('flame-ring',actor.x,actor.y,2,{floor:true,duration:1.1});
   for(let j=0;j<7;j++){
    const a=j*Math.PI*2/7+.2;
    emit('fire-pillar',actor.x+Math.cos(a)*79,actor.y+Math.sin(a)*68,.93,{duration:.9,delay:.04+j*.028})
   }
   emit('fire-tornado',actor.x,actor.y,1.2,{duration:.85})
  }else{
   emit('magic-circle',t.x,t.y+17,2.15,{floor:true,duration:1.27});
   emit('arcane-rain',t.x,t.y+16,1.55,{duration:1.32});
   impact(id,t.x,t.y,true)
  }
  return true
 }
 return false
}

window.RPOlympFX={emit,sprite:spriteFx};

function cast(key,actor,m,options={}){
 if(!actor||!available(actor.id)||!['a','q','e','r','f'].includes(key))return false;
 if(key==='f'&&isCaster(actor.id)&&actor!==p){
  const pt=m||{x:actor.x+(actor.flip?-64:64),y:actor.y};
  conjure(actor,true);zoneEffects(actor.id,pt);
  if(actor.id==='pyro')emit('ground-flames',pt.x,pt.y+10,1.55,{floor:true,duration:1,delay:.8,life:3});
  else impact(actor.id,pt.x,pt.y-12,true,1.5);
  return true
 }
 const id=actor.id, x=options.origin?.x??actor.x,y=options.origin?.y??actor.y,t=aim(actor,m);
 if(isCaster(id))return castPx(key,actor,m,options);
 if(key==='e'){add('swirl',id,x,y-12,52,.4);add('burst',id,actor.x,actor.y-14,45,.35,.1)}
 else if(key==='r'){add('swirl',id,x,y-5,190,.7);for(let j=0;j<6;j++){const a=j*Math.PI/3;add('burst',id,x+Math.cos(a)*64,y+Math.sin(a)*64-10,46,.42,.1+j*.03)}}
 else add('burst',id,t.x,t.y,key==='q'?48:28,.32);
 return true
}
// ---- F: Meteoro (pyro) and Fenda astral (mage)
const SQM=1;
function near(pt,v){return tileDistance({...cell(pt.x,pt.y),x:pt.x,y:pt.y},v)<=SQM}
function hitArea(pt,mult){let n=0;for(const v of monsters){if(v.dead||v.passive||!near(pt,v))continue;damageMob(v,Armory.spellDamage()*mult);n++}return n}
function conjure(o,big){
 if(o.id==='clerig')return;
 const fire=o.id==='pyro';
 emit(fire?'fire-cast':'arcane-cast',o.x+(o.flip?-1:1)*15,o.y-23,big?.95:.68,{duration:big?.52:.32})
}
function zoneEffects(id,pt){
 if(id==='pyro'){
  emit('flame-ring',pt.x,pt.y,1,{duration:.8,floor:true});
  emit('meteor-strike',pt.x,pt.y,1.4,{delay:.56});
 }else{
  emit('magic-circle',pt.x,pt.y+2,1.1,{floor:true,duration:1.5});
  emit('gravity-well',pt.x,pt.y-11,1.08,{duration:1.5})
 }
}

function castF(){
 if(!p||!F_SKILL[p.id]||p.dead||p.samDash||paused||mapOpen)return false;
 const s=F_SKILL[p.id];if(worldTime<(p.cd.f||0))return false;
 if(p.mp<s.cost){notify('Mana insuficiente');return false}
 const m=target&&!target.dead?target:nearest(7*TILE);
 if(!m||m.passive){notify('Selecione um inimigo próximo');return false}
 if(tileDistance(p,m)>7){notify('Alvo fora do alcance');return false}
 p.mp-=s.cost;p.cd.f=worldTime+s.cd;target=m;face(p,m.x-p.x,m.y-p.y);action(p,'attack',.55);
 const pt={x:m.x,y:m.y},now=worldTime;window.dispatchEvent(new CustomEvent('rp-ol-f',{detail:pt}));
 conjure(p,true);
 if(p.id==='pyro')zones.push({kind:'meteor',x:pt.x,y:pt.y,impact:now+.8,end:now+3.8,next:now+1.5,hit:false});
 else zones.push({kind:'rift',x:pt.x,y:pt.y,end:now+1.5,closed:false});
 zoneEffects(p.id,pt);
 log(s.name+' utilizada.','good');return true
}
function tickZones(){
 if(!zones.length)return;const now=worldTime;
 for(const z of zones){
  if(z.kind==='meteor'){
   if(!z.hit&&now>=z.impact){
    z.hit=true;hitArea(z,3.2);samShake={born:worldTime,life:.28,amp:3};
    emit('ground-flames',z.x,z.y+10,1.55,{floor:true,duration:1,life:3})
   }
   while(z.hit&&now>=z.next&&z.next<=z.end){z.next+=.7;hitArea(z,.35)}
  }else if(!z.closed&&now>=z.end){
   z.closed=true;hitArea(z,2.6);impact('mage',z.x,z.y-12,true)
  }
 }
 zones=zones.filter(z=>z.kind==='meteor'?now<z.end+.05:!z.closed)
}

function slowed(o){for(const z of zones)if(z.kind==='rift'&&!z.closed&&near(z,o))return true;return false}
// ---- hooks
function trackShots(){
 if(!p||!isCaster(p.id)){live.clear();return}
 const now=new Set(shots);
 for(const s of shots)if(!live.has(s))live.set(s,p.id);
 for(const [s,id] of live)if(!now.has(s)){live.delete(s);impact(id,s.tx,s.ty,!!s.rpQ,0,s.angle||0)}
}
const air=samAirFX;samAirFX=function(c){air(c);trackShots();const now=clock();effects=effects.filter(a=>worldTime<a.start+a.duration);for(const a of effects){const t=(worldTime-a.start)/a.duration;if(t<0||t>=1)continue;const x=a.projectile?a.x+(a.to.x-a.x)*t:a.x,y=a.projectile?a.y+(a.to.y-a.y)*t:a.y;legacyFrame(c,a.kind,a.id,a.projectile?3:Math.floor(t*sheets[a.kind].n),x,y,a.size)}fx=fx.filter(e=>now<e.until);for(const e of fx)if(e.layer==='air')drawPx(c,e,now)};
if(typeof samGroundFX==='function'){const ground=samGroundFX;samGroundFX=function(c){ground(c);const now=clock();for(const e of fx)if(e.layer==='floor')drawPx(c,e,now)}}
if(!window.rpAlphaTick){
 const a=attack;attack=function(){const ok=a();if(ok&&p&&isCaster(p.id))conjure(p,false);return ok};
 const s=skill;skill=function(key){if(!p||p.id==="dwarf"||!available(p.id))return s(key);const before=p.cd[key],m=target&&!target.dead?target:nearest(p.c.type==='ranged'?7*TILE:p.c.range+24),origin={x:p.x,y:p.y};const count=shots.length,ringCount=rings.length,partCount=particles.length;const out=s(key);if(p.cd[key]!==before){if(isCaster(p.id)){if(rings.length>ringCount)rings.length=ringCount;if(particles.length>partCount)particles.length=partCount;if(key==='q'&&shots.length>count){conjure(p,true);shots[shots.length-1].rpQ=true}}cast(key,p,m,{origin,shot:shots.length>count})}return out};
 const up=update;update=function(dt){up(dt);if(p)tickZones()};
 const adv=advance;advance=function(o,dt){if(zones.length&&o&&o!==p&&!o.dead&&slowed(o))dt*=.45;return adv(o,dt)};
 const flag=v=>{try{return !!v()}catch{return false}};
 window.addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='g'||e.ctrlKey||e.metaKey||e.altKey)return;if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return;if(!p||!F_SKILL[p.id])return;if(!flag(()=>ready)||flag(()=>paused)||flag(()=>mapOpen))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)castF()},true);
 // G is the 4th skill for these classes (F is the 2nd consumable slot). The auto farm toggle is T, in hunt.js.
 // HUD: F button between R and the potion, with the same look as the others.
 function icon(id){const s=F_SKILL[id],ca=document.createElement('canvas');ca.width=ca.height=48;ca.className='rp-glyph';const draw=()=>{const g=ca.getContext('2d'),sh=px[s.icon];g.imageSmoothingEnabled=false;const gr=g.createRadialGradient(24,23,3,24,24,34);gr.addColorStop(0,s.color+'88');gr.addColorStop(.65,'#202b2c');gr.addColorStop(1,'#101718');g.fillStyle=gr;g.fillRect(0,0,48,48);if(!sh.im.naturalWidth)return;const k=sh.w>=48?1:Math.max(1,Math.floor(40/sh.w));const w=sh.w*k,h=sh.h*k;g.drawImage(sh.im,s.frame*sh.w,0,sh.w,sh.h,Math.round(24-w/2),Math.round(24-h/2),w,h)};if(px[s.icon].im.complete)draw();else px[s.icon].im.addEventListener('load',draw,{once:true});return ca}
 const css=document.createElement('style');css.textContent='body.rp-moba.rp-touch #sk-f{right:138px;bottom:56px;width:50px;height:50px}@media(orientation:landscape) and (max-height:520px){body.rp-moba.rp-touch #sk-f{right:119px;bottom:47px;width:44px;height:44px}}';document.head.append(css);
 const create=createSkills;createSkills=function(){create();const old=document.getElementById('sk-f');if(old)old.remove();if(!p||!F_SKILL[p.id])return;const s=F_SKILL[p.id],b=document.createElement('button');b.className='skill';b.id='sk-f';b.dataset.kind='f';b.title=s.name+' — '+s.desc+' · '+s.cost+' mana · '+s.cd+' s';b.setAttribute('aria-label',b.title);b.innerHTML='<span class="key">G</span><span class="nm"></span><span class="cool"></span>';b.querySelector('.nm').textContent=s.name;b.prepend(icon(p.id));const cost=document.createElement('span');cost.className='rp-mana-cost';cost.textContent=s.cost;b.append(cost);b.onclick=()=>castF();const h=document.getElementById('sk-h');if(h)h.before(b);else document.getElementById('skills')?.append(b)};
 const ui=updateUI;updateUI=function(){ui();const b=document.getElementById('sk-f');if(!b||!p||!F_SKILL[p.id])return;const s=F_SKILL[p.id],remain=Math.max(0,(p.cd.f||0)-worldTime);b.querySelector('.cool').textContent=remain>0?Math.ceil(remain):'';b.style.setProperty('--rp-cool',Math.min(1,remain/s.cd));b.classList.toggle('rp-cooling',remain>0);b.classList.toggle('rp-no-mana',p.mp<s.cost);b.setAttribute('aria-disabled',String(p.dead||remain>0||p.mp<s.cost))};
}
// @include clerig-art.js
// @include clerig-fx.js
const oldSelect=selectClass;selectClass=function(i,announce){effects=[];fx=[];zones=[];live.clear();return oldSelect(i,announce)};
window.RPClassFX={clear(){effects=[];fx=[];zones=[];live.clear()},teleport(x,y){emit('teleport-in',x,y,1.12,{duration:.62})},cast,castF,drawProjectile,available,skills:F_SKILL,ready:()=>Object.values(sheets).every(x=>x.im.complete&&x.im.naturalWidth>0)&&Object.values(px).every(x=>x.im.complete&&x.im.naturalWidth>0),count:()=>effects.length+fx.length,zones:()=>zones.length};
})();
