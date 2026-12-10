export function renderRecipeCards(container, recipes) {
  container.replaceChildren();
  recipes.forEach((recipe, index) => {
    const article = document.createElement("article");
    article.className = "recipe-card";

    const head = document.createElement("div");
    head.className = "recipe-card-head";
    const number = document.createElement("span");
    number.className = "recipe-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const headingWrap = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = recipe.title;
    const description = document.createElement("p");
    description.textContent = recipe.description || "一份适合手边食材的家常做法。";
    headingWrap.append(title, description);
    head.append(number, headingWrap);

    const meta = document.createElement("div");
    meta.className = "recipe-meta";
    for (const text of [
      recipe.timeMinutes ? `${recipe.timeMinutes} 分钟` : "时间未注明",
      recipe.difficulty,
      recipe.servings
    ]) {
      const item = document.createElement("span");
      item.textContent = text;
      meta.append(item);
    }

    const ingredientBlock = createRecipeBlock("食材用量");
    const ingredientListElement = document.createElement("ul");
    ingredientListElement.className = "recipe-ingredient-list";
    for (const item of recipe.ingredients) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      const amount = document.createElement("strong");
      name.textContent = item.name;
      amount.textContent = item.amount || "适量";
      row.append(name, amount);
      ingredientListElement.append(row);
    }
    ingredientBlock.append(ingredientListElement);

    const stepBlock = createRecipeBlock("做法");
    const steps = document.createElement("ol");
    steps.className = "recipe-steps";
    recipe.steps.forEach((step) => {
      const item = document.createElement("li");
      item.textContent = step;
      steps.append(item);
    });
    stepBlock.append(steps);

    article.append(head, meta);

    if (recipe.missingIngredients.length) {
      const missing = document.createElement("div");
      missing.className = "recipe-missing";
      const label = document.createElement("strong");
      label.textContent = "需要补充";
      const text = document.createElement("span");
      text.textContent = recipe.missingIngredients.join("、");
      missing.append(label, text);
      article.append(missing);
    }

    article.append(ingredientBlock, stepBlock);

    if (recipe.tips.length) {
      const tipBlock = createRecipeBlock("小贴士");
      tipBlock.classList.add("recipe-tip-block");
      const tips = document.createElement("ul");
      for (const tip of recipe.tips) {
        const item = document.createElement("li");
        item.textContent = tip;
        tips.append(item);
      }
      tipBlock.append(tips);
      article.append(tipBlock);
    }

    if (recipe.allergens.length) {
      const allergens = document.createElement("p");
      allergens.className = "recipe-allergens";
      allergens.textContent = `过敏原提示：${recipe.allergens.join("、")}`;
      article.append(allergens);
    }

    container.append(article);
  });
}

function createRecipeBlock(titleText) {
  const section = document.createElement("section");
  section.className = "recipe-block";
  const heading = document.createElement("h4");
  heading.textContent = titleText;
  section.append(heading);
  return section;
}
