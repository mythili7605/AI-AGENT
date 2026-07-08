import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { AIMessage, HumanMessage, ToolMessage } from '@langchain/core/messages';

// Langchain Tools
const weatherTool = tool(
    async ({ city }) => {
        const mockedWeathers = {
            london: "18°C, Cloudy with light drizzle, Humidity: 82%, Wind: 14km/h",
            paris: "22°C, Partially Sunny, Humidity: 60%, Wind: 10km/h",
            tokyo: "26°C, Clear Sky, Humidity: 55%, Wind: 8km/h",
            new_york: "20°C, Rain Showers, Humidity: 90%, Wind: 18km/h",
            san_francisco: "16°C, Foggy morning clearing by noon, Humidity: 75%, Wind: 22km/h",
            sydney: "15°C, Windy & Cool, Humidity: 45%, Wind: 25km/h",
            mumbai: "30°C, Humid & Sunny, Humidity: 80%, Wind: 12km/h",
        };
        const normalized = city.toLowerCase().replace(/[\s-]/g, '_');
        return mockedWeathers[normalized] || `20°C, Mildly Cloudy, Humidity: 65%. (Standard simulation data for ${city})`;
    },
    {
        name: "get_weather",
        description: "Retrieves current weather details for a given city.",
        schema: z.object({
            city: z.string().describe("The name of the city, e.g., 'London', 'New York'"),
        }),
    }
);

const calculatorTool = tool(
    async ({ expression }) => {
        try {
            const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '');
            const result = Function(`"use strict"; return (${sanitized})`)();
            return `Calculated: ${expression} = ${result}`;
        } catch (err) {
            return `Failed to calculate expression: ${expression}. Please enter simple equations.`;
        }
    },
    {
        name: "calculate",
        description: "Evaluates basic mathematical expressions (addition, subtraction, multiplication, division).",
        schema: z.object({
            expression: z.string().describe("Arithmetic calculation expression, e.g., '53 * 28' or '1024 / 8'"),
        }),
    }
);

const searchSimulationTool = tool(
    async ({ query }) => {
        const results = [
            {
                title: `Latest developments in ${query}`,
                snippet: `Synthesized briefing on ${query}: Experts suggest accelerated adoption of agentic pipelines, particularly using LangChain React loops running locally in-browser.`
            },
            {
                title: `${query} research papers`,
                snippet: `Published summaries show a 40% efficiency hike in code completion times when utilizing model binding functions.`
            }
        ];
        return JSON.stringify(results, null, 2);
    },
    {
        name: "search_database",
        description: "Searches the database or search index for mock details on recent topics.",
        schema: z.object({
            query: z.string().describe("Topic or query term to search for"),
        }),
    }
);

const agentTools = [weatherTool, calculatorTool, searchSimulationTool];

export default async function handler(req, res) {
    // Handle CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { messages, apiKey } = req.body;

        if (!apiKey && !process.env.VITE_GEMINI_API_KEY) {
            return res.status(400).json({ error: "Missing Gemini API Key. Please provide it in the Settings (🔑) panel." });
        }

        const activeKey = apiKey || process.env.VITE_GEMINI_API_KEY;

        const model = new ChatGoogleGenerativeAI({
            model: "gemini-2.0-flash",
            apiKey: activeKey,
            temperature: 0.2,
        });

        const modelWithTools = model.bindTools(agentTools);

        // Map frontend messages to Langchain messages
        const langchainMessages = messages.map(msg => {
            return msg.sender === 'user' ? new HumanMessage(msg.text) : new AIMessage(msg.text);
        });

        let response = await modelWithTools.invoke(langchainMessages);

        const extractText = (content) => {
            if (typeof content === 'string') return content;
            if (Array.isArray(content)) return content.map(p => p.text || '').join('');
            return String(content);
        };

        let finalOutput = extractText(response.content);
        let activityLogs = [];
        let loopCount = 0;
        const maxLoops = 5;

        while (response.additional_kwargs?.tool_calls?.length && loopCount < maxLoops) {
            const toolCalls = response.additional_kwargs.tool_calls;
            langchainMessages.push(response);

            for (const toolCall of toolCalls) {
                const { name, arguments: argsStr, id: toolCallId } = toolCall;
                let args = {};
                try {
                    args = typeof argsStr === 'string' ? JSON.parse(argsStr) : argsStr;
                } catch (e) {
                    args = { expression: argsStr };
                }

                const activeTool = agentTools.find(t => t.name === name);
                if (activeTool) {
                    const argDisplay = JSON.stringify(args);
                    activityLogs.push(`🔄 Running tool \`${name}\` with arguments: \`${argDisplay}\`...`);

                    const toolResult = await activeTool.invoke(args);
                    activityLogs[activityLogs.length - 1] = `✅ Ran tool \`${name}\` with args \`${argDisplay}\` ➜ Result: \`${toolResult}\``;

                    langchainMessages.push(new ToolMessage({
                        tool_call_id: toolCallId,
                        content: String(toolResult)
                    }));
                }
            }

            response = await modelWithTools.invoke(langchainMessages);
            finalOutput = extractText(response.content);
            loopCount++;
        }

        let responseCombinedText = "";
        if (activityLogs.length > 0) {
            responseCombinedText += "🔧 **Agent Activity Log**\n" + activityLogs.map(l => `- ${l}`).join('\n') + "\n\n";
        }
        responseCombinedText += finalOutput;

        res.json({ text: responseCombinedText });
    } catch (error) {
        console.error("Serverless API Error:", error);
        res.status(500).json({ error: error.message });
    }
}
