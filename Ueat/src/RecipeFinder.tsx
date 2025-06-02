import React, { useState, useRef, useEffect } from 'react';
import Ingredients from './Ingredients';
import './animations.css';

interface RecipeDisplayProps {
    setDisplay: React.Dispatch<React.SetStateAction<boolean>>;
    sharedVariable: number;
    setSharedVariable: React.Dispatch<React.SetStateAction<number>>;
  }
interface Recipe {
  id: number;
  title: string;
  image: string;
  missedIngredientCount: number;
  missedIngredients: Ingredients[];
  usedIngredientCount: number;
  unusedIngredients: Ingredients[];
  cuisines?: string[];
  preparationMinutes?: number;
  servings?: number;
  extendedIngredients?: ExtendedIngredient[];
  analyzedInstructions?: AnalyzedInstruction[];
  instructions?: string;
  readyInMinutes?: number;
  ingredients?: string;
}

interface ExtendedIngredient {
  id: number;
  amount: number;
  unit: string;
  name: string;
}

interface AnalyzedInstruction {
  steps: RecipeStep[];
}

interface RecipeStep {
  number: number;
  step: string;
}

interface Ingredients {
  name: string;
}
export let id = 0;
export function sendID(idNumber: number){
    id = idNumber;
}

interface TimerState {
  isRunning: boolean;
  timeLeft: number;
  stepIndex: number | null;
}

const RecipeFinder: React.FC<RecipeDisplayProps> = ({ setDisplay, setSharedVariable }) => {
  const [inputValue, setInputValue] = useState('');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingInfo, setLoadingInfo] = useState(false); // New state for loading recipe information
  const [error, setError] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<{ [key: string]: boolean }>({});
  const [checkedIngredients, setCheckedIngredients] = useState<{ [key: string]: boolean }>({});
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [completedSteps, setCompletedSteps] = useState<{ [key: number]: boolean }>({});
  const [timer, setTimer] = useState<TimerState>({ isRunning: false, timeLeft: 0, stepIndex: null });
  const timerRef = useRef<number | null>(null);

  const apikey = '5594f49e044544d3afdccc085c6c1949';

  const getRecipeInfo = async (id: number) => {
    setLoadingInfo(true); // Set loading for recipe information
    setError(null);

    const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${apikey}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      setSelectedRecipe(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoadingInfo(false); // Reset loading for recipe information
    }
  };

  const getRecipe = async (value: string) => {
    setLoading(true);
    setError(null);

    const valueArray = value.split(',');
    const trimmedArray = valueArray.map((ingredient) => ingredient.trim());
    const newValue = trimmedArray.join(',');

    const url = `https://api.spoonacular.com/recipes/findByIngredients?apiKey=${apikey}&ingredients=${newValue}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      setRecipes(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const showRecipe = () => {
    if (loading) {
      return (
        <div className="loading-skeleton">
          <div className="loading-skeleton"></div>
          <div className="loading-skeleton"></div>
          <div className="loading-skeleton"></div>
        </div>
      );
    }

    if (error) {
      return <h4 className="error-message">{error}</h4>;
    }

    if (recipes.length === 0) {
      return <h4 className="no-results">No match found in our database</h4>;
    }

    return (
      <div className="recipes-grid">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="recipe-card">
            <h4 
              onClick={() => getRecipeInfo(recipe.id)}
              className="recipe-title"
            >
              {recipe.title}
            </h4>
            <img
              src={recipe.image}
              onClick={() => {
                setSharedVariable(recipe.id);
                sendID(recipe.id);
                setDisplay(false);
              }}
              alt={recipe.title}
            />
            <div className="ingredients-list">
              <div className="match-badge">
                {Math.floor(recipe.usedIngredientCount / (recipe.missedIngredientCount + recipe.usedIngredientCount + recipe.unusedIngredients.length) * 100)}% Match
              </div>
              <h5 className="ingredients-title">Missing Recipe Ingredients:</h5>
              <div className="ingredients-grid">
                {recipe.missedIngredients.map((ing, index) => (
                  <span key={index} className="ingredient-tag">{ing.name}</span>
                ))}
              </div>
              <h5 className="ingredients-title">Unused Ingredients:</h5>
              <div className="ingredients-grid">
                {recipe.unusedIngredients.length === 0 ? (
                  <span className="ingredient-tag">No unused ingredients</span>
                ) : (
                  recipe.unusedIngredients.map((ing, index) => (
                    <span key={index} className="ingredient-tag">{ing.name}</span>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Timer functions
  const startTimer = (minutes: number, stepIndex: number) => {
    setTimer({
      isRunning: true,
      timeLeft: minutes * 60,
      stepIndex
    });
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setTimer({ isRunning: false, timeLeft: 0, stepIndex: null });
  };

  useEffect(() => {
    if (timer.isRunning) {
      timerRef.current = window.setInterval(() => {
        setTimer(prev => {
          if (prev.timeLeft <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return { isRunning: false, timeLeft: 0, stepIndex: null };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timer.isRunning]);

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const toggleIngredient = (ingredient: string) => {
    setCheckedIngredients(prev => ({
      ...prev,
      [ingredient]: !prev[ingredient]
    }));
  };

  const toggleStep = (index: number) => {
    setActiveStep(prev => prev === index ? null : index);
    if (completedSteps[index]) {
      setCompletedSteps(prev => {
        const newState = { ...prev };
        delete newState[index];
        return newState;
      });
    }
  };

  const completeStep = (index: number) => {
    setCompletedSteps(prev => ({
      ...prev,
      [index]: true
    }));
    setActiveStep(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const printRecipe = () => {
    window.print();
  };

  const showSelectedRecipe = () => {
    if (!selectedRecipe) {
      return null;
    }

    // Parse the recipe data
    const cuisines = selectedRecipe.cuisines || [];
    const prepTime = selectedRecipe.readyInMinutes || selectedRecipe.preparationMinutes || 'N/A';
    const servings = selectedRecipe.servings || 'N/A';
    
    // Parse ingredients string into an array
    const ingredientsList = selectedRecipe.ingredients
      ? selectedRecipe.ingredients.split(',').map(ing => ing.trim())
      : [];

    // Parse instructions if they exist in the HTML format
    let steps: string[] = [];
    if (selectedRecipe.instructions) {
      // Extract steps from the HTML content
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = selectedRecipe.instructions;
      const olElement = tempDiv.querySelector('ol');
      if (olElement) {
        steps = Array.from(olElement.getElementsByTagName('li')).map(li => li.textContent || '');
      }
    }

    return (
      <div className="recipe-details">
        <button className="print-recipe" onClick={printRecipe}>
          <span>📄</span> Print Recipe
        </button>

        <div className="recipe-header">
          <h2 className="recipe-title-large">{selectedRecipe.title}</h2>
          <img 
            src={selectedRecipe.image} 
            alt={selectedRecipe.title}
            className="selected-recipe-image"
          />
        </div>

        <div className="recipe-section">
          <div 
            className={`section-header ${collapsedSections.metadata ? 'collapsed' : ''}`}
            onClick={() => toggleSection('metadata')}
          >
            <h3 className="section-title">
              <span>📋</span> Recipe Details
            </h3>
            <span className="section-icon">▼</span>
          </div>
          <div className={`section-content ${collapsedSections.metadata ? 'collapsed' : ''}`}>
            <div className="recipe-metadata">
              <div className="metadata-item">
                <span className="metadata-label">Cuisine:</span>
                <span className="metadata-value">{cuisines.join(', ') || 'Not specified'}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Prep Time:</span>
                <span className="metadata-value">{prepTime} minutes</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Servings:</span>
                <span className="metadata-value">{servings} people</span>
              </div>
            </div>
          </div>
        </div>

        <div className="recipe-section">
          <div 
            className={`section-header ${collapsedSections.ingredients ? 'collapsed' : ''}`}
            onClick={() => toggleSection('ingredients')}
          >
            <h3 className="section-title">
              <span>🥘</span> Ingredients
            </h3>
            <span className="section-icon">▼</span>
          </div>
          <div className={`section-content ${collapsedSections.ingredients ? 'collapsed' : ''}`}>
            <ul className="ingredients-list">
              {ingredientsList.map((ingredient, index) => (
                <li 
                  key={index} 
                  className={`ingredient-item ${checkedIngredients[ingredient] ? 'checked' : ''}`}
                  onClick={() => toggleIngredient(ingredient)}
                >
                  <input
                    type="checkbox"
                    className="ingredient-checkbox"
                    checked={checkedIngredients[ingredient] || false}
                    onChange={() => {}}
                  />
                  <span className="metadata-value">{ingredient}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="recipe-section">
          <div 
            className={`section-header ${collapsedSections.steps ? 'collapsed' : ''}`}
            onClick={() => toggleSection('steps')}
          >
            <h3 className="section-title">
              <span>👨‍🍳</span> Instructions
            </h3>
            <span className="section-icon">▼</span>
          </div>
          <div className={`section-content ${collapsedSections.steps ? 'collapsed' : ''}`}>
            <ol className="steps-list">
              {steps.map((step, index) => (
                <li 
                  key={index} 
                  className={`step-item ${activeStep === index ? 'active' : ''} ${completedSteps[index] ? 'completed' : ''}`}
                  onClick={() => toggleStep(index)}
                >
                  {step}
                  {activeStep === index && (
                    <button 
                      className="timer-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startTimer(5, index); // Default 5 minutes, you can adjust
                      }}
                    >
                      ⏱️ Start Timer
                    </button>
                  )}
                  {activeStep === index && (
                    <button 
                      className="timer-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        completeStep(index);
                      }}
                    >
                      ✓ Complete Step
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {timer.isRunning && (
          <div className="timer-modal">
            <div className="timer-display">
              {formatTime(timer.timeLeft)}
            </div>
            <div className="timer-controls">
              <button 
                className="timer-button timer-start"
                onClick={() => stopTimer()}
              >
                Stop Timer
              </button>
              <button 
                className="timer-button timer-reset"
                onClick={() => {
                  stopTimer();
                  completeStep(timer.stepIndex!);
                }}
              >
                Complete Step
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleSubmit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const search = inputValue.toLowerCase();
    getRecipe(search);
  };

  return (
    <div className="recipe-finder-container">
      <form onSubmit={handleSubmit} className="search-form">
        <label htmlFor="input">Enter Ingredients (comma-separated):</label>
        <input
          type="text"
          id="input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="e.g., chicken, rice, tomatoes"
          required
        />
        <div className="button-group">
          <button type="submit" className="search-button">
            {loading ? 'Searching...' : 'Search Recipes'}
          </button>
          <button 
            onClick={() => setDisplay(false)}
            className="display-button"
          >
            View Recipe Details
          </button>
        </div>
      </form>

      <div className="results-container">
        {showRecipe()}
        {loadingInfo && (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
            <p>Loading recipe information...</p>
          </div>
        )}
        {showSelectedRecipe()}
      </div>
    </div>
  );
};

export default RecipeFinder;
